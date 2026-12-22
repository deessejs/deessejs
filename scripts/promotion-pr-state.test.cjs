const assert = require("node:assert/strict")
const { readFileSync } = require("node:fs")
const test = require("node:test")

const {
	getComparedStagingSha,
	getPromotionReadinessReasons,
	getPromotionPrAction,
	getStaleSnapshotPrAction,
	isPromotionSnapshotCurrent,
} = require("./promotion-pr-state.cjs")

const previousSha = "1".repeat(40)
const currentSha = "2".repeat(40)

test("scopes the promotion App token to ref reads and pull request writes", () => {
	const workflow = readFileSync(".github/workflows/promote-staging.yml", "utf8")
	const tokenStep = workflow.match(/- name: Create promotion App token([\s\S]*?)(?=\n      - name:)/)?.[1]

	assert.ok(tokenStep, "promotion App token step exists")
	assert.match(tokenStep, /permission-contents:\s*read\b/)
	assert.match(tokenStep, /permission-pull-requests:\s*write\b/)
	assert.doesNotMatch(tokenStep, /permission-contents:\s*write\b/)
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
			authorType: "Bot",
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
			authorType: "Bot",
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
			authorType: "Bot",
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
			authorType: "User",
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
			authorType: "Bot",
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
			authorType: "Bot",
			previousStagingSha: currentSha,
			currentStagingSha: currentSha,
			currentPullRequestHeadSha: previousSha,
		}),
		"return-to-draft",
	)
})

test("re-reads readiness and drafts a bot PR made ready during reconciliation", () => {
	assert.equal(
		getStaleSnapshotPrAction({ authorType: "Bot", isDraft: false }),
		"return-to-draft",
	)
})

test("keeps a still-draft bot PR unchanged after a stale snapshot", () => {
	assert.equal(
		getStaleSnapshotPrAction({ authorType: "Bot", isDraft: true }),
		"already-draft",
	)
})

test("does not alter a human-owned PR during stale-snapshot handling", () => {
	assert.equal(
		getStaleSnapshotPrAction({ authorType: "User", isDraft: false }),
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
