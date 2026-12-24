import assert from "node:assert/strict"
import test from "node:test"
import {
  assertCurrentVersionPackagesSource,
  isVersionPackagesPullRequest,
  validateVersionPackagesPullRequest,
} from "./validate-version-packages-pr.mjs"

const candidate = {
  repository: "deessejs/deessejs",
  headRepository: "deessejs/deessejs",
  headRef: "automation/version-packages",
  baseRef: "staging",
  headSha: "a".repeat(40),
  remoteHeadSha: "a".repeat(40),
  currentStagingSha: "b".repeat(40),
}

test("only the same-repository rolling version branch targeting staging is a candidate", () => {
  assert.equal(isVersionPackagesPullRequest(candidate), true)
  assert.equal(isVersionPackagesPullRequest({ ...candidate, headRepository: "fork/deessejs" }), false)
  assert.equal(isVersionPackagesPullRequest({ ...candidate, headRef: "user/automation-version-packages" }), false)
  assert.equal(isVersionPackagesPullRequest({ ...candidate, baseRef: "main" }), false)
})

test("a candidate whose branch head moved after the pull request event fails closed", () => {
  assert.throws(
    () => validateVersionPackagesPullRequest({ ...candidate, remoteHeadSha: "c".repeat(40) }),
    /no longer matches the reserved rolling version branch/,
  )
})

test("a candidate whose latest replay source is stale fails closed", () => {
  assert.throws(
    () => assertCurrentVersionPackagesSource("b".repeat(40), "d".repeat(40)),
    /version-preparation tree is stale/,
  )
})
