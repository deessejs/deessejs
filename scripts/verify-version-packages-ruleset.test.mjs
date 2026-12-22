import assert from "node:assert/strict"
import test from "node:test"
import { validateVersionPackagesRuleset } from "./verify-version-packages-ruleset.mjs"

const appId = 123456
const rulesetId = 789
const baselineSha = "a".repeat(40)

function fixture() {
  const rules = ["creation", "deletion", "non_fast_forward", "update"].map((type) => ({ type }))
  return {
    ruleset: {
      id: rulesetId,
      name: "Release package versions: bot-owned branch",
      source_type: "Repository",
      source: "deessejs/deessejs",
      target: "branch",
      enforcement: "active",
      conditions: {
        ref_name: { include: ["refs/heads/automation/version-packages"], exclude: [] },
      },
      bypass_actors: [{ actor_type: "Integration", actor_id: appId, bypass_mode: "always" }],
      rules,
    },
    effectiveRules: rules.map((rule) => ({ ...rule, ruleset_id: rulesetId })),
    rulesetId,
    appId,
    baselineSha,
    repository: "deessejs/deessejs",
  }
}

test("accepts the active exact-branch ruleset with only the release App bypass", () => {
  assert.equal(validateVersionPackagesRuleset(fixture()), true)
})

test("fails closed when the configured ruleset is absent or inactive", () => {
  assert.throws(() => validateVersionPackagesRuleset({ ...fixture(), ruleset: undefined }), /not returned by GitHub/)
  const inactive = fixture()
  inactive.ruleset.enforcement = "disabled"
  assert.throws(() => validateVersionPackagesRuleset(inactive), /not active/)

  const redacted = fixture()
  delete redacted.ruleset.bypass_actors
  assert.throws(() => validateVersionPackagesRuleset(redacted), /GitHub omitted bypass_actors/)
})

test("fails closed for a wrong target, missing protections, or an extra human bypass", () => {
  const wrongTarget = fixture()
  wrongTarget.ruleset.conditions.ref_name.include = ["refs/heads/automation/*"]
  assert.throws(() => validateVersionPackagesRuleset(wrongTarget), /must target only/)

  const missingUpdate = fixture()
  missingUpdate.ruleset.rules = missingUpdate.ruleset.rules.filter((rule) => rule.type !== "update")
  assert.throws(() => validateVersionPackagesRuleset(missingUpdate), /missing rules: update/)

  const extraBypass = fixture()
  extraBypass.ruleset.bypass_actors.push({ actor_type: "RepositoryRole", actor_id: 5, bypass_mode: "always" })
  assert.throws(() => validateVersionPackagesRuleset(extraBypass), /only bypass actor/)
})

test("fails closed when another active ruleset contributes effective branch rules", () => {
  const value = fixture()
  value.effectiveRules.push({ type: "update", ruleset_id: 999 })
  assert.throws(() => validateVersionPackagesRuleset(value), /another active ruleset/)
})

test("requires an explicit full SHA for first branch adoption", () => {
  assert.throws(() => validateVersionPackagesRuleset({ ...fixture(), baselineSha: undefined }), /reviewed full Git commit SHA/)
})
