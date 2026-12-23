function getComparedStagingSha(body) {
	const match = /Compared staging ([0-9a-f]{40}) \(/i.exec(body ?? "")
	return match?.[1] ?? null
}

const PROMOTION_BOT = { login: "github-actions[bot]", id: 41898282 }

function isPromotionBot(user) {
	return user?.login === PROMOTION_BOT.login && user?.id === PROMOTION_BOT.id
}

function getPromotionPrAction({
	isDraft,
	author,
	previousStagingSha,
	currentStagingSha,
	currentPullRequestHeadSha,
}) {
	if (!isPromotionBot(author)) {
		return "leave-human-pr"
	}
	if (
		!isDraft &&
		((previousStagingSha !== null &&
			previousStagingSha !== currentStagingSha) ||
			currentPullRequestHeadSha !== currentStagingSha)
	) {
		return "return-to-draft"
	}
	return "update-summary"
}

function isPromotionSnapshotCurrent({
	expectedMainSha,
	expectedStagingSha,
	currentMainSha,
	currentStagingSha,
}) {
	return (
		expectedMainSha === currentMainSha &&
		expectedStagingSha === currentStagingSha
	)
}

function getStaleSnapshotPrAction({ author, isDraft }) {
	if (!isPromotionBot(author)) {
		return "leave-human-pr"
	}
	return isDraft ? "already-draft" : "return-to-draft"
}

function getPromotionReadinessReasons({
	eventStagingSha,
	expectedMainSha,
	expectedStagingSha,
	currentMainSha,
	currentStagingSha,
	mergeTreeSha,
	stagingTreeSha,
	pendingChangesetCount,
}) {
	const reasons = []
	if (eventStagingSha !== expectedStagingSha) {
		reasons.push("the workflow event SHA is not the current staging head")
	}
	if (
		expectedMainSha !== currentMainSha ||
		expectedStagingSha !== currentStagingSha
	) {
		reasons.push("main or staging moved during readiness calculation")
	}
	if (!mergeTreeSha) {
		reasons.push("main and staging conflict when merged")
	} else if (mergeTreeSha !== stagingTreeSha) {
		reasons.push("main contains content not present in staging")
	}
	if (pendingChangesetCount > 0) {
		reasons.push("pending changesets remain on staging")
	}
	return reasons
}

function escapeMarkdownText(value) {
	return String(value)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/[\\`*_{}\[\]()#+.!|~]/g, "\\$&")
		.replace(/[\r\n]+/g, " ")
}

function markdownCode(value) {
	const content = String(value).replace(/[\r\n]+/g, " ")
	const longestBackticks = Math.max(0, ...[...content.matchAll(/`+/g)].map(match => match[0].length))
	const fence = "`".repeat(longestBackticks + 1)
	const padding = /^ | $|^`|`$/.test(content) ? " " : ""
	return `${fence}${padding}${content}${padding}${fence}`
}

function renderPromotionBody({
	ready,
	reasons = [],
	pendingChangesetCount = 0,
	pullRequests = [],
	changesetPaths = [],
	versions = [],
	migrations = [],
	stagingSha,
	stagingTree,
	mainSha,
	mainTree,
	checksStatus = "pending",
}) {
	const isPendingChangesetsReason = reason => /^pending changesets remain(?: on staging)?(?::|$)/i.test(reason)
	const hasPendingChangesets = reasons.some(isPendingChangesetsReason)
	const otherReasons = reasons
		.filter(reason => !isPendingChangesetsReason(reason))
		.map(escapeMarkdownText)
	const status = ready ? "READY" : "BLOCKED"
	const summary = ready
		? "All promotion prerequisites are satisfied."
		: hasPendingChangesets
			? `${Number(pendingChangesetCount)} pending Changesets.`
			: otherReasons.length > 0
				? otherReasons.join("; ")
			: "Promotion prerequisites could not be confirmed."
	const prs = pullRequests.length
		? pullRequests.map(({ number, title }) => {
			const label = title ? escapeMarkdownText(title) : "Title unavailable"
			return `- [#${Number(number)}](https://github.com/deessejs/deessejs/pull/${Number(number)}): ${label}`
		}).join("\n")
		: "No included pull requests were identified."
	const versionLines = versions.length
		? versions.map(({ path, version }) => `- ${markdownCode(path)}: ${escapeMarkdownText(version)}`).join("\n")
		: "No package version changes."
	const migrationLines = migrations.length
		? migrations.map(({ status: change, path }) => `- ${markdownCode(`${change} ${path}`)}`).join("\n")
		: "No database migration changes."
	const blockers = [
		...(hasPendingChangesets ? ["Consume the pending Changesets before promotion."] : []),
		...otherReasons,
	].join("; ") || "None."
	const checks = checksStatus === "success" ? "Passed for the current staging head." : checksStatus === "failure" ? "Failing for the current staging head." : "Pending or not yet confirmed for the current staging head."
	const next = ready
		? "Wait for the staging checks to pass, then a human can review and mark this proposal ready."
		: "Resolve the blockers above, then let the staging workflow reconcile this proposal."
	return [
		`## Promotion readiness: ${status}`,
		`**${summary}**`,
		"",
		"### Included pull requests",
		prs,
		"",
		"### Package versions",
		versionLines,
		"",
		"### Database migrations",
		migrationLines,
		"",
		"### Readiness checklist",
		`- Pending Changesets: **${Number(pendingChangesetCount)}**${Number(pendingChangesetCount) === 0 ? "" : " (must be consumed before promotion)"}`,
		`- Staging checks: **${checks}**`,
		`- Blockers: ${blockers}`,
		`- Next: ${escapeMarkdownText(next)}`,
		"",
		"<details>",
		"<summary>Exact snapshot paths and SHAs</summary>",
		"",
		`- Staging: ${markdownCode(stagingSha ?? "unavailable")} (tree ${markdownCode(stagingTree ?? "unavailable")})`,
		`- Main: ${markdownCode(mainSha ?? "unavailable")} (tree ${markdownCode(mainTree ?? "unavailable")})`,
		`Compared staging ${escapeMarkdownText(stagingSha ?? "unavailable")} (${escapeMarkdownText(stagingTree ?? "unavailable")}) with main ${escapeMarkdownText(mainSha ?? "unavailable")} (${escapeMarkdownText(mainTree ?? "unavailable")}).`,
		...(changesetPaths.length ? ["- Pending Changeset paths:", ...[...new Set(changesetPaths)].sort().map(path => `  - ${markdownCode(path)}`)] : []),
		...(migrations.length ? ["- Migration paths:", ...migrations.map(({ status: change, path }) => `  - ${markdownCode(`${change} ${path}`)}`)] : []),
		"",
		"</details>",
		"",
		"This is a human-reviewed promotion proposal. No merge or deployment is performed by this workflow.",
	].join("\n")
}

function getPromotionChecksStatus(checkRuns) {
	if (!Array.isArray(checkRuns) || checkRuns.length === 0) return "unavailable"
	if (checkRuns.some(run => run.status !== "completed")) return "pending"
	const successfulConclusions = new Set(["success", "neutral", "skipped"])
	return checkRuns.every(run => successfulConclusions.has(run.conclusion))
		? "success"
		: "failure"
}

module.exports = {
	getComparedStagingSha,
	isPromotionBot,
	getPromotionReadinessReasons,
	renderPromotionBody,
	getPromotionChecksStatus,
	getPromotionPrAction,
	getStaleSnapshotPrAction,
	isPromotionSnapshotCurrent,
}
