import { command } from "../lib/command.js"
import { runAddBlock, type AddProgress } from "../utils/add-block.js"
import {
  commandOutput,
  type OutcomeOf,
  json,
  text,
  none,
  diagnostic,
  messageOf,
} from "../output/lifecycle.js"

function planText(event: Extract<AddProgress, { kind: "plan" }>) {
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
const output = commandOutput<OutcomeOf<typeof runAddBlock>, AddProgress>({
  progress: {
    json: (e) =>
      e.kind === "confirm"
        ? diagnostic(
            `Plan: ${e.count} file change${e.count === 1 ? "" : "s"} for target ${e.target}.`
          )
        : none(),
    text: (e, verbose) =>
      e.kind === "plan" && verbose ? diagnostic(planText(e)) : none(),
  },
  success: {
    json,
    text: (r) => {
      if ("alreadyInstalled" in r)
        return text("Already installed for this target and source revision.")
      if ("dryRun" in r) return text("Dry run complete. No files were changed.")
      return text(
        (r.dependenciesInstalled ? "Dependencies installed.\n" : "") +
          `Added ${r.block.name} to target ${r.target}.`
      )
    },
  },
  cancelled: { json, text: () => text("Cancelled. No files were changed.") },
  rejection: {
    json: (e) =>
      json({
        ok: false,
        command: "add",
        code: "add_failed",
        message: messageOf(e),
      }),
    text: (e) => diagnostic("Error: " + messageOf(e)),
  },
})
export const addCommand = command("add", runAddBlock, output)
  .description(
    "Add a published, GitHub, or local block to a selected project package"
  )
  .argument(
    "<source>",
    "published block slug, GitHub repository/directory URL, or local block directory"
  )
  .requiredOption("--target <id>", "package target id declared in deesse.json")
  .option("--ref <ref>", "Git ref for a GitHub source")
  .option(
    "--organization <slug>",
    "resolve an organization-owned block release"
  )
  .option("--dry-run", "print the plan without writing files")
  .option(
    "--install",
    "optionally install dependencies after applying the plan"
  )
  .option("--yes", "confirm and apply the plan without an interactive prompt")
