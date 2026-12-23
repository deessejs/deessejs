const assert = require("node:assert/strict")
const { readFileSync } = require("node:fs")
const test = require("node:test")

const {
	getComparedStagingSha,
	isPromotionBot,
	getPromotionReadinessReasons,
	getPromotionPrAction,
	getStaleSnapshotPrAction,
	isPromotionSnapshotCurrent,
	renderPromotionBody,
	getPromotionChecksStatus,
} = require("./promotion-pr-state.cjs")

const previousSha = "1".repeat(40)
const currentSha = "2".repeat(40)

test("uses installation-token-compatible repository endpoints and checks immutable PR ownership", () => {
	const workflow = readFileSync(".github/workflows/promote-staging.yml", "utf8")
	const reconcileJob = workflow.match(/\n  reconcile:\n([\s\S]*?)(?=\n  [a-z][\w-]*:\n|$)/)?.[1]
	const readinessJob = workflow.match(/\n  promotion-readiness:\n([\s\S]*?)(?=\n  [a-z][\w-]*:\n|$)/)?.[1]

	assert.ok(reconcileJob, "promotion reconcile job exists")
	assert.match(
		reconcileJob,
		/permissions:\n\s+contents:\s*read\n\s+pull-requests:\s*write\b/,
	)
	assert.match(
		reconcileJob,
		/github-token:\s*\$\{\{\s*secrets\.GITHUB_TOKEN\s*\}\}/,
	)
	assert.doesNotMatch(reconcileJob, /RELEASE_AUTOMATION_APP_(?:ID|PRIVATE_KEY)/)
	assert.match(readinessJob, /permissions:\n\s+contents:\s*read\b/)
	assert.doesNotMatch(readinessJob, /pull-requests:\s*write/)
	assert.doesNotMatch(reconcileJob, /github\.rest\.users\.getAuthenticated\(\)/)
	assert.match(reconcileJob, /github\.rest\.git\.getRef\(/)
	assert.match(reconcileJob, /github\.rest\.pulls\.list\(/)
	assert.match(reconcileJob, /github\.rest\.pulls\.get\(/)
	assert.match(reconcileJob, /github\.rest\.pulls\.update\(/)
	assert.match(reconcileJob, /github\.rest\.pulls\.create\(/)
	assert.match(reconcileJob, /github\.graphql\(/)
	assert.match(reconcileJob, /author:\s*existing\.user/)
	assert.match(reconcileJob, /author:\s*livePr\.user/)
	assert.match(reconcileJob, /isPromotionBot\(created\.user\)/)
	assert.equal(isPromotionBot({ login: "github-actions[bot]", id: 41898282 }), true)
	assert.equal(isPromotionBot({ login: "github-actions[bot]", id: 7 }), false)
	assert.equal(isPromotionBot({ login: "a-human", id: 41898282 }), false)
})

test("reads the exact staging SHA from a prior promotion summary", () => {
	assert.equal(
		getComparedStagingSha(`Summary\nCompared staging ${previousSha} (tree) with main ...`),
		previousSha,
	)
})

test("returns a ready bot PR to draft when staging advances", () => {
	assert.equal(
		getPromotionPrAction({
			isDraft: false,
			author: { login: "github-actions[bot]", id: 41898282 },
			previousStagingSha: previousSha,
			currentStagingSha: currentSha,
			currentPullRequestHeadSha: currentSha,
		}),
		"return-to-draft",
	)
})

test("keeps an unchanged ready bot PR ready", () => {
	assert.equal(
		getPromotionPrAction({
			isDraft: false,
			author: { login: "github-actions[bot]", id: 41898282 },
			previousStagingSha: currentSha,
			currentStagingSha: currentSha,
			currentPullRequestHeadSha: currentSha,
		}),
		"update-summary",
	)
})

test("keeps an already draft bot PR in draft", () => {
	assert.equal(
		getPromotionPrAction({
			isDraft: true,
			author: { login: "github-actions[bot]", id: 41898282 },
			previousStagingSha: previousSha,
			currentStagingSha: currentSha,
			currentPullRequestHeadSha: currentSha,
		}),
		"update-summary",
	)
})

test("leaves a human-owned PR unchanged", () => {
	assert.equal(
		getPromotionPrAction({
			isDraft: false,
			author: { login: "a-human", id: 123 },
			previousStagingSha: previousSha,
			currentStagingSha: currentSha,
			currentPullRequestHeadSha: currentSha,
		}),
		"leave-human-pr",
	)
})

test("does not change readiness when a prior SHA cannot be established", () => {
	assert.equal(
		getPromotionPrAction({
			isDraft: false,
			author: { login: "github-actions[bot]", id: 41898282 },
			previousStagingSha: null,
			currentStagingSha: currentSha,
			currentPullRequestHeadSha: currentSha,
		}),
		"update-summary",
	)
})

test("returns a ready bot PR to draft when its own head is not the current snapshot", () => {
	assert.equal(
		getPromotionPrAction({
			isDraft: false,
			author: { login: "github-actions[bot]", id: 41898282 },
			previousStagingSha: currentSha,
			currentStagingSha: currentSha,
			currentPullRequestHeadSha: previousSha,
		}),
		"return-to-draft",
	)
})

test("re-reads readiness and drafts a bot PR made ready during reconciliation", () => {
	assert.equal(
		getStaleSnapshotPrAction({
			author: { login: "github-actions[bot]", id: 41898282 },
			isDraft: false,
		}),
		"return-to-draft",
	)
})

test("keeps a still-draft bot PR unchanged after a stale snapshot", () => {
	assert.equal(
		getStaleSnapshotPrAction({
			author: { login: "github-actions[bot]", id: 41898282 },
			isDraft: true,
		}),
		"already-draft",
	)
})

test("does not alter a human-owned PR during stale-snapshot handling", () => {
	assert.equal(
		getStaleSnapshotPrAction({
			author: { login: "a-human", id: 123 },
			isDraft: false,
		}),
		"leave-human-pr",
	)
})

test("accepts a snapshot only while both target refs stay exact", () => {
	const expected = {
		expectedMainSha: previousSha,
		expectedStagingSha: currentSha,
	}
	assert.equal(
		isPromotionSnapshotCurrent({
			...expected,
			currentMainSha: previousSha,
			currentStagingSha: currentSha,
		}),
		true,
	)
	assert.equal(
		isPromotionSnapshotCurrent({
			...expected,
			currentMainSha: previousSha,
			currentStagingSha: "3".repeat(40),
		}),
		false,
	)
	assert.equal(
		isPromotionSnapshotCurrent({
			...expected,
			currentMainSha: "4".repeat(40),
			currentStagingSha: currentSha,
		}),
		false,
	)
})

test("accepts only a stable, changeset-free staging merge snapshot", () => {
	assert.deepEqual(
		getPromotionReadinessReasons({
			eventStagingSha: currentSha,
			expectedMainSha: previousSha,
			expectedStagingSha: currentSha,
			currentMainSha: previousSha,
			currentStagingSha: currentSha,
			mergeTreeSha: "5".repeat(40),
			stagingTreeSha: "5".repeat(40),
			pendingChangesetCount: 0,
		}),
		[],
	)
})

test("rejects stale event, moved refs, conflicts, main-only content, and pending changesets", () => {
	assert.deepEqual(
		getPromotionReadinessReasons({
			eventStagingSha: previousSha,
			expectedMainSha: previousSha,
			expectedStagingSha: currentSha,
			currentMainSha: "6".repeat(40),
			currentStagingSha: "7".repeat(40),
			mergeTreeSha: "8".repeat(40),
			stagingTreeSha: "9".repeat(40),
			pendingChangesetCount: 2,
		}),
		[
			"the workflow event SHA is not the current staging head",
			"main or staging moved during readiness calculation",
			"main contains content not present in staging",
			"pending changesets remain on staging",
		],
	)
	assert.deepEqual(
		getPromotionReadinessReasons({
			eventStagingSha: currentSha,
			expectedMainSha: previousSha,
			expectedStagingSha: currentSha,
			currentMainSha: previousSha,
			currentStagingSha: currentSha,
			mergeTreeSha: null,
			stagingTreeSha: "5".repeat(40),
			pendingChangesetCount: 0,
		}),
		["main and staging conflict when merged"],
	)
})

test("renders readable promotion details and preserves the exact snapshot marker", () => {
	const body = renderPromotionBody({
		ready: false,
		reasons: ["pending changesets remain on staging"],
		pendingChangesetCount: 2,
		changesetPaths: [".changeset/a.md", ".changeset/b.md"],
		pullRequests: [{ number: 42, title: "feat: add catalog" }],
		versions: [{ path: "packages/example/package.json", version: "2.0.0" }],
		migrations: [{ status: "A", path: "packages/database/drizzle/0001_init.sql" }],
		stagingSha: currentSha,
		stagingTree: "3".repeat(40),
		mainSha: previousSha,
		mainTree: "4".repeat(40),
	})

	assert.match(body, /## Promotion readiness: BLOCKED/)
	assert.match(body, /- \[#42\]\(https:\/\/github\.com\/deessejs\/deessejs\/pull\/42\): feat: add catalog/)
	assert.match(body, /Pending Changesets: \*\*2\*\*/)
	assert.match(body, /<details>[\s\S]*\.changeset\/a\.md[\s\S]*<\/details>/)
	assert.match(body, new RegExp(`Compared staging ${currentSha} \\(${"3".repeat(40)}\\) with main ${previousSha} \\(${"4".repeat(40)}\\)\\.`))
})

test("summarizes pending Changeset blockers and keeps their paths collapsed", () => {
	const paths = [
		"bright-mice-restore", "calm-logs-listen", "canonical-issuer-paths", "clean-viewer-pagination",
		"clear-registry-item-types", "clear-templates-unpublish", "components-sections-live-registry",
		"core-api-database-boundary", "core-auth-admin-routes", "core-domain-extraction",
		"direct-fetch-client-methods", "enable-project-hosting", "fresh-rivers-resolve",
		"fresh-schemas-wait", "managed-flags-pilot", "managed-neon-databases",
		"managed-project-env-vars", "neat-tests-isolate", "quiet-auth-order", "quiet-components-sections",
		"quiet-issuers-align", "quiet-origin-guard", "quiet-project-settings", "quiet-rivers-provision",
		"quiet-rivers-signup", "quiet-routes-grow", "quiet-routes-shift", "quiet-viewer-layout",
		"remove-auth-instance-option", "safe-button-preview-adapter", "safe-hosting-diagnostics",
		"safe-template-draft-delete", "safe-template-removal", "silent-stars-diagnose",
		"source-alias-internal-imports", "tidy-core-client-context", "tidy-dingos-playbook",
		"tidy-middleware-layout", "tidy-neon-migration-grants", "tidy-rivers-accept",
		"tidy-search-suspense", "warm-hosted-import", "warm-lizards-compose", "witty-bags-join",
	].map(name => `.changeset/${name}.md`)
	assert.equal(paths.length, 44)
	const body = renderPromotionBody({
		ready: false,
		reasons: ["pending changesets remain on staging", "main and staging conflict when merged"],
		pendingChangesetCount: paths.length,
		changesetPaths: paths,
		stagingSha: currentSha,
		stagingTree: "3".repeat(40),
		mainSha: previousSha,
		mainTree: "4".repeat(40),
	})
	const overview = body.slice(0, body.indexOf("<details>"))

	assert.match(overview, /44 pending Changesets\./)
	assert.match(overview, /Consume the pending Changesets before promotion\./)
	assert.match(overview, /main and staging conflict when merged/)
	for (const path of paths) {
		assert.doesNotMatch(overview, new RegExp(path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
		assert.equal(body.split(path).length - 1, 1, `${path} appears once in collapsed details`)
	}
	assert.match(body, /Pending Changesets: \*\*44\*\*/)

	const workflowReasonBody = renderPromotionBody({
		ready: false,
		reasons: [`pending changesets remain: ${paths.join(", ")}`],
		pendingChangesetCount: paths.length,
		stagingSha: currentSha,
		stagingTree: "3".repeat(40),
		mainSha: previousSha,
		mainTree: "4".repeat(40),
	})
	assert.match(workflowReasonBody, /44 pending Changesets\./)
	assert.match(workflowReasonBody, /Consume the pending Changesets before promotion\./)
	assert.doesNotMatch(workflowReasonBody.slice(0, workflowReasonBody.indexOf("<details>")), /\.changeset\//)
})

test("escapes untrusted titles and renders useful empty sections without fake readiness", () => {
	const body = renderPromotionBody({
		ready: false,
		pullRequests: [{ number: 7, title: "<img src=x onerror=alert(1)> [click](javascript:alert(1))" }],
		stagingSha: currentSha,
		mainSha: previousSha,
	})

	assert.match(body, /Promotion readiness: BLOCKED/)
	assert.match(body, /&lt;img src=x onerror=alert\\\(1\\\)&gt;/)
	assert.doesNotMatch(body, /<img/)
	assert.match(body, /\\\[click\\\]\\\(javascript:alert\\\(1\\\)\\\)/)
	assert.doesNotMatch(body, /(?<!\\)\[click\]\(javascript:/)
	assert.match(body, /No package version changes\./)
	assert.match(body, /No database migration changes\./)
	assert.match(body, /Pending Changesets: \*\*0\*\*/)
	assert.match(body, /Promotion prerequisites could not be confirmed\./)
})

test("reports checks as successful only for accepted completed conclusions", () => {
	assert.equal(getPromotionChecksStatus([]), "unavailable")
	assert.equal(getPromotionChecksStatus([{ status: "queued", conclusion: null }]), "pending")
	assert.equal(getPromotionChecksStatus([
		{ status: "completed", conclusion: "success" },
		{ status: "completed", conclusion: "neutral" },
		{ status: "completed", conclusion: "skipped" },
	]), "success")
	for (const conclusion of ["failure", "cancelled", "action_required", "timed_out", "startup_failure", "stale", null]) {
		assert.equal(getPromotionChecksStatus([{ status: "completed", conclusion }]), "failure", conclusion)
	}
})
