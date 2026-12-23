import { execFileSync } from "node:child_process"

export const RELEASE_PACKAGES = [
  "@deessejs/cli",
  "@deessejs/drizzle-adapter",
  "@deessejs/ui",
  "deesse",
]

const allowedPackages = new Set(RELEASE_PACKAGES)

export function parsePackageSelection(value, label) {
  const packages = value
    ? value.split(",").map((name) => name.trim()).filter(Boolean)
    : []
  if (new Set(packages).size !== packages.length || packages.some((name) => !allowedPackages.has(name))) {
    throw new Error(`${label} must contain unique names from the public release allowlist.`)
  }
  return packages.sort()
}

export function normalizeVersionPlan({ canaryPackages = [], stablePackages = [] } = {}) {
  const canary = [...canaryPackages].sort()
  const stable = [...stablePackages].sort()
  for (const [label, packages] of [["Canary", canary], ["Stable", stable]]) {
    if (new Set(packages).size !== packages.length || packages.some((name) => !allowedPackages.has(name))) {
      throw new Error(`${label} selection must contain unique names from the public release allowlist.`)
    }
  }
  if (canary.some((name) => stable.includes(name))) {
    throw new Error("A package cannot be selected for canary and stable preparation in the same run.")
  }
  return { canaryPackages: canary, stablePackages: stable }
}

function runPnpm(cwd, args) {
  execFileSync("pnpm", args, { cwd, stdio: "inherit" })
}

function withFilters(packages) {
  return packages.flatMap((name) => ["--filter", name])
}

export function prepareVersionPackages({ cwd, canaryPackages, stablePackages }) {
  const plan = normalizeVersionPlan({ canaryPackages, stablePackages })
  const selected = [...new Set([...plan.canaryPackages, ...plan.stablePackages])].sort()
  if (!selected.length) {
    runPnpm(cwd, ["version", "-r", "--no-git-checks"])
    return plan
  }

  runPnpm(cwd, ["lane", "main", ...withFilters(selected)])
  runPnpm(cwd, ["lane", "canary", ...withFilters(selected)])
  runPnpm(cwd, ["version", "-r", "--no-git-checks", ...withFilters(selected)])
  if (plan.stablePackages.length) {
    runPnpm(cwd, ["lane", "main", ...withFilters(plan.stablePackages)])
    runPnpm(cwd, ["version", "-r", "--no-git-checks", ...withFilters(plan.stablePackages)])
  }
  return plan
}

export function planTrailers(plan) {
  const normalized = normalizeVersionPlan(plan)
  return [
    `Version-Packages-Canary: ${normalized.canaryPackages.join(",")}`,
    `Version-Packages-Stable: ${normalized.stablePackages.join(",")}`,
  ]
}

export function parsePlanTrailers(message) {
  const canary = message.match(/^Version-Packages-Canary: (.*)$/m)?.[1]
  const stable = message.match(/^Version-Packages-Stable: (.*)$/m)?.[1]
  if (canary === undefined || stable === undefined) {
    throw new Error("Generated version commit is missing its exact package selection trailers.")
  }
  return normalizeVersionPlan({
    canaryPackages: parsePackageSelection(canary, "Canary selection"),
    stablePackages: parsePackageSelection(stable, "Stable selection"),
  })
}
