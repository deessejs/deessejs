import { command } from "../lib/command.js"
import { type AddProgress } from "../utils/add-block.js"
import {
  addSuccessPayload,
  confirmChanges,
  installDependencies,
  previewPlan,
  resolveAddPlan,
} from "../utils/add-block.js"
import type { AddOptions } from "../utils/add-types.js"
import { applyAddPlan } from "../utils/add-executor.js"
import { planText } from "./add.format.js"
import type { ExecuteAddBlock } from "./add.types.js"
import {
  commandOutput,
  type OutcomeOf,
  success,
  cancelled,
  json,
  text,
  none,
  diagnostic,
  messageOf,
  type Invocation,
} from "../output/lifecycle.js"

const output = commandOutput<OutcomeOf<ExecuteAddBlock>, AddProgress>({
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

export const addCommand = command({
  name: "add",
  output,
  handler: async (
    ctx: Invocation<AddProgress>,
    source: string,
    options: AddOptions
  ) => {
    const prepared = await resolveAddPlan(source, options)
    const base = { ok: true, command: "add", applied: false } as const
    if (!prepared.plan.writes.length)
      return success({ ...base, alreadyInstalled: true, target: options.target })
    const plan = previewPlan(ctx, prepared, options.target)
    if (options.dryRun) return success({ ...base, dryRun: true, plan })
    if (!options.yes && !(await confirmChanges(ctx, plan)))
      return cancelled({ ...base, cancelled: true })
    await applyAddPlan(prepared.cwd, prepared.plan.writes)
    await installDependencies(prepared, options.install)
    return success(addSuccessPayload(prepared, options))
  },
})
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
