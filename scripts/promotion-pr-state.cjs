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

module.exports = {
	getComparedStagingSha,
	isPromotionBot,
	getPromotionReadinessReasons,
	getPromotionPrAction,
	getStaleSnapshotPrAction,
	isPromotionSnapshotCurrent,
}
