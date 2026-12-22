const assert = require("node:assert/strict")
const test = require("node:test")

const {
	getComparedStagingSha,
	getPromotionPrAction,
	getStaleSnapshotPrAction,
	isPromotionSnapshotCurrent,
} = require("./promotion-pr-state.cjs")

const previousSha = "1".repeat(40)
const currentSha = "2".repeat(40)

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
