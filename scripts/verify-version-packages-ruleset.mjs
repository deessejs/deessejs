const branch = "automation/version-packages"
const requiredRuleTypes = ["creation", "deletion", "non_fast_forward", "update"]

function fail(message) {
  throw new Error(`Version branch ownership check failed: ${message}`)
}

export function validateVersionPackagesRuleset({ ruleset, effectiveRules, rulesetId, appId, baselineSha, repository }) {
  if (!/^\d+$/.test(String(rulesetId))) fail("RELEASE_AUTOMATION_RULESET_ID must be configured.")
  if (!/^\d+$/.test(String(appId))) fail("RELEASE_AUTOMATION_APP_ID must be configured as a numeric GitHub App ID.")
  if (!/^[0-9a-f]{40,64}$/.test(baselineSha ?? "")) {
    fail("RELEASE_AUTOMATION_BRANCH_BASELINE_SHA must identify a reviewed full Git commit SHA.")
  }
  if (!ruleset || String(ruleset.id) !== String(rulesetId)) fail("the configured ruleset was not returned by GitHub.")
  if (
    ruleset.source_type !== "Repository" ||
    String(ruleset.source).toLowerCase() !== String(repository).toLowerCase()
  ) {
    fail("the configured ruleset must be owned by this repository.")
  }
  if (ruleset.name !== "Release package versions: bot-owned branch") fail("the configured ruleset has an unexpected name.")
  if (ruleset.target !== "branch" || ruleset.enforcement !== "active") {
    fail("the configured branch ruleset is not active.")
  }
  if (!Object.hasOwn(ruleset, "bypass_actors")) {
    fail(
      "GitHub omitted bypass_actors. Its REST API only returns this field to a requester with write access to the ruleset; the current Rulesets: read token cannot establish the required sole-App bypass.",
    )
  }

  const refCondition = ruleset.conditions?.ref_name
  if (
    !refCondition ||
    refCondition.include?.length !== 1 ||
    refCondition.include[0] !== `refs/heads/${branch}` ||
    (refCondition.exclude?.length ?? 0) !== 0
  ) {
    fail(`the ruleset must target only refs/heads/${branch}, with no exclusions.`)
  }

  const bypassActors = ruleset.bypass_actors
  if (
    bypassActors.length !== 1 ||
    bypassActors[0].actor_type !== "Integration" ||
    Number(bypassActors[0].actor_id) !== Number(appId) ||
    bypassActors[0].bypass_mode !== "always"
  ) {
    fail("the only bypass actor must be the configured Release Automation GitHub App.")
  }

  const configuredRuleTypes = new Set((ruleset.rules ?? []).map((rule) => rule.type))
  const missingRuleTypes = requiredRuleTypes.filter((type) => !configuredRuleTypes.has(type))
  if (missingRuleTypes.length) fail(`the ruleset is missing rules: ${missingRuleTypes.join(", ")}.`)

  if (!Array.isArray(effectiveRules) || effectiveRules.length === 0) {
    fail("GitHub did not report active effective rules for the branch.")
  }
  if (effectiveRules.some((rule) => String(rule.ruleset_id) !== String(rulesetId))) {
    fail("another active ruleset also applies to the branch; review and remove overlapping rulesets.")
  }
  const effectiveRuleTypes = new Set(effectiveRules.map((rule) => rule.type))
  const missingEffectiveTypes = requiredRuleTypes.filter((type) => !effectiveRuleTypes.has(type))
  if (missingEffectiveTypes.length) {
    fail(`GitHub's effective branch rules omit: ${missingEffectiveTypes.join(", ")}.`)
  }

  return true
}

async function getJson(url, token) {
  const response = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2026-03-10",
    },
  })
  if (!response.ok) {
    fail(`GitHub rules API returned HTTP ${response.status}; confirm the App has Rulesets: read permission and the configured ruleset ID is visible.`)
  }
  return response.json()
}

export async function verifyVersionPackagesRuleset(env = process.env) {
  const token = env.GH_TOKEN
  const repository = env.GITHUB_REPOSITORY
  const apiUrl = env.GITHUB_API_URL ?? "https://api.github.com"
  const rulesetId = env.RELEASE_AUTOMATION_RULESET_ID
  const appId = env.RELEASE_AUTOMATION_APP_ID
  const baselineSha = env.RELEASE_AUTOMATION_BRANCH_BASELINE_SHA
  if (!token || !repository) fail("the scoped GitHub App token or repository context is unavailable.")

  const [owner, repo] = repository.split("/")
  if (!owner || !repo || repository.split("/").length !== 2) fail("GITHUB_REPOSITORY is malformed.")
  const apiBase = apiUrl.endsWith("/") ? apiUrl : `${apiUrl}/`
  const rulesetUrl = new URL(`repos/${owner}/${repo}/rulesets/${encodeURIComponent(rulesetId ?? "")}`, apiBase)
  const effectiveRulesUrl = new URL(
    `repos/${owner}/${repo}/rules/branches/${encodeURIComponent(branch)}`,
    apiBase,
  )
  const [ruleset, effectiveRules] = await Promise.all([
    getJson(rulesetUrl, token),
    getJson(effectiveRulesUrl, token),
  ])
  validateVersionPackagesRuleset({ ruleset, effectiveRules, rulesetId, appId, baselineSha, repository })
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  try {
    await verifyVersionPackagesRuleset()
    process.stdout.write("Verified active bot-only ruleset and effective branch rules.\n")
  } catch (error) {
    console.error(`::error::${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}
