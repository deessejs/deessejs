import assert from "node:assert/strict"
import test from "node:test"

const successfulConclusions = new Set(["success", "neutral"])

function readinessFailures(evidence) {
  evidence ??= {}
  const failures = []
  const sha = evidence.currentHeadSha

  if (evidence.prState !== "open" || evidence.base !== "staging") failures.push("PR identity/state")
  if (evidence.coordinatorVerified !== true) failures.push("coordinator verification")
  if (!sha || evidence.recheckedHeadSha !== sha) failures.push("current head")
  if (evidence.mergeable !== true) failures.push("merge conflict state")
  if (evidence.isDraft !== false) failures.push("draft state")

  const review = evidence.review
  if (
    !review?.independent ||
    !review.id ||
    !review.url ||
    review.state !== "COMMENTED" ||
    review.verdict !== "clean" ||
    review.headSha !== sha ||
    review.blockingFindingsResolved !== true
  ) {
    failures.push("independent exact-head review")
  }

  if (
    !Array.isArray(evidence.requiredChecks) ||
    evidence.requiredChecks.length === 0 ||
    evidence.requiredChecks.some(
      (check) => check.headSha !== sha || !successfulConclusions.has(check.conclusion),
    )
  ) {
    failures.push("required checks")
  }

  const proof = evidence.behavioralProof
  if (!proof?.action || !proof?.observedResult) failures.push("behavioral proof")
  if (proof?.scrollChanged && (!proof.scrollObserved || proof.screenshotOnly)) {
    failures.push("scroll behavior proof")
  }
  if (evidence.unresolvedBlockingThreads !== 0) failures.push("review threads")

  return failures
}

function labelDecision({ operation, invalidationReason, evidence }) {
  if (operation === "remove") return { action: "remove", failures: [] }
  if (operation !== "apply") return { action: "remove", failures: ["unknown operation"] }
  if (invalidationReason) return { action: "remove", failures: [invalidationReason] }

  const failures = readinessFailures(evidence)
  return { action: failures.length === 0 ? "apply" : "remove", failures }
}

const validEvidence = {
  prState: "open",
  base: "staging",
  coordinatorVerified: true,
  currentHeadSha: "a".repeat(40),
  recheckedHeadSha: "a".repeat(40),
  mergeable: true,
  isDraft: false,
  review: {
    independent: true,
    id: "review-1",
    url: "https://github.com/deessejs/deessejs/pull/1#pullrequestreview-1",
    state: "COMMENTED",
    verdict: "clean",
    headSha: "a".repeat(40),
    blockingFindingsResolved: true,
  },
  requiredChecks: [{ headSha: "a".repeat(40), conclusion: "success" }],
  behavioralProof: { action: "Run the focused fixture", observedResult: "All gate decisions match the expected outcomes." },
  unresolvedBlockingThreads: 0,
}

test("applies only when the complete exact-head gate and behavioral proof pass", () => {
  assert.deepEqual(labelDecision({ operation: "apply", evidence: validEvidence }), {
    action: "apply",
    failures: [],
  })
})

test("removes readiness after a push, failed check, blocking review, or lost evidence", () => {
  for (const invalidationReason of [
    "head-push",
    "required-check-failed",
    "required-check-pending",
    "required-check-missing",
    "blocking-review",
    "evidence-missing",
  ]) {
    assert.equal(
      labelDecision({ operation: "apply", invalidationReason, evidence: validEvidence }).action,
      "remove",
      invalidationReason,
    )
  }
})

test("fails closed for missing, pending, failed, or stale required checks", () => {
  for (const requiredChecks of [
    [],
    [{ headSha: "a".repeat(40), conclusion: "pending" }],
    [{ headSha: "a".repeat(40), conclusion: "failure" }],
    [{ headSha: "b".repeat(40), conclusion: "success" }],
  ]) {
    assert.equal(
      labelDecision({ operation: "apply", evidence: { ...validEvidence, requiredChecks } }).action,
      "remove",
    )
  }
})

test("fails closed when the reviewer record or behavioral evidence is missing", () => {
  for (const patch of [
    { review: undefined },
    { behavioralProof: undefined },
    { coordinatorVerified: false },
  ]) {
    assert.equal(labelDecision({ operation: "apply", evidence: { ...validEvidence, ...patch } }).action, "remove")
  }
})

test("removes readiness when the coordinator cannot recheck the current head", () => {
  assert.equal(labelDecision({ operation: "apply" }).action, "remove")
})

test("fails closed for a stale head, merge conflict, or unresolved blocking thread", () => {
  for (const patch of [
    { recheckedHeadSha: "b".repeat(40) },
    { mergeable: false },
    { unresolvedBlockingThreads: 1 },
  ]) {
    assert.equal(labelDecision({ operation: "apply", evidence: { ...validEvidence, ...patch } }).action, "remove")
  }
})

test("does not accept a screenshot alone as proof that scrolling works", () => {
  const behavioralProof = {
    action: "Scroll the list",
    observedResult: "The next items appear",
    scrollChanged: true,
    scrollObserved: false,
    screenshotOnly: true,
  }

  assert.equal(
    labelDecision({ operation: "apply", evidence: { ...validEvidence, behavioralProof } }).action,
    "remove",
  )
})
