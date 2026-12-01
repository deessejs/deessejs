import type { AddProgress } from "../utils/add-block.js"
export { runAddBlock as executeAddBlock } from "../utils/add-block.js"

export function planText(event: Extract<AddProgress, { kind: "plan" }>) {
  const { plan, packageName } = event
  return [
    `Plan ${plan.block.name} ${plan.block.version} -> ${plan.target} (${packageName})`,
    ...plan.writes.map((w) => `  ${w.action} ${w.path}`),
    ...plan.manualSteps.map((step) => `  manual step: ${step}`),
    ...(plan.block.name === "upstash-redis"
      ? [
          "  manual step: Create an Upstash Redis database and set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in your local environment. This command never handles credential values or provisions an account.",
        ]
      : []),
  ].join("\n")
}
