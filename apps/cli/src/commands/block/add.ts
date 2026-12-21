import { command } from "@/lib/command.js"
import type { AddPlanSummary, AddProgress } from "@/utils/add-block.js"
import {
  addSuccessPayload,
  confirmChanges,
  installDependencies,
  previewPlan,
  resolveAddPlan,
} from "@/utils/add-block.js"
import type { AddOptions } from "@/utils/add-types.js"
import { applyAddPlan } from "@/utils/add-executor.js"
import {
  commandOutput,
  type Outcome,
  success,
  cancelled,
  json,
  text,
  none,
  diagnostic,
  messageOf,
  type Invocation,
} from "@/output/lifecycle.js"

const output = commandOutput<
  Outcome<
    | {
        ok: true
        command: "add"
        applied: false
        alreadyInstalled: true
        target: string
      }
    | {
        ok: true
        command: "add"
        applied: false
        dryRun: true
        plan: AddPlanSummary
      }
    | ReturnType<typeof addSuccessPayload>,
    never,
    { ok: true; command: "add"; applied: false; cancelled: true }
  >,
  AddProgress
>({
  progress: {
    json: (e) =>
      e.kind === "confirm"
        ? diagnostic(`Plan: ${JSON.stringify(e.writes)}`)
        : none(),
    text: (e, verbose) => {
      if (e.kind !== "plan" || !verbose) return none()
      const { plan, packageName } = e
      return diagnostic(
        [
          `Plan ${plan.block.name} ${plan.block.version} -> ${plan.target} (${packageName})`,
          ...plan.writes.flatMap((write) => [
            `  ${write.action} ${write.path}`,
            ...(write.operations ?? []).map((operation) => `    ${operation}`),
          ]),
          ...plan.manualSteps.map((step) => `  manual step: ${step}`),
          ...(plan.block.name === "upstash-redis"
            ? [
                "  manual step: Create an Upstash Redis database and set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in your local environment. This command never handles credential values or provisions an account.",
              ]
            : []),
        ].join("\n")
      )
    },
  },
  success: {
    json,
    text: (r) => {
      if ("alreadyInstalled" in r)
        return text("Already installed for this destination and source revision.")
      if ("dryRun" in r) return text("Dry run complete. No files were changed.")
      return text(
        (r.dependenciesInstalled ? "Dependencies installed.\n" : "") +
          `Added ${r.block.name} to ${r.target}.`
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

export const blockAddCommand = command({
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
      return success({
        ...base,
        alreadyInstalled: true,
        target: prepared.displayTarget,
      })
    const plan = previewPlan(ctx, prepared, prepared.displayTarget)
    if (options.dryRun) return success({ ...base, dryRun: true, plan })
    if (!options.yes && !(await confirmChanges(ctx, plan)))
      return cancelled({ ...base, cancelled: true })
    await applyAddPlan(prepared.cwd, prepared.plan.writes)
    await installDependencies(prepared, options.install)
    return success(addSuccessPayload(prepared, options))
  },
})
  .description(
    "Add a published, GitHub, or local block to a package or as a workspace app"
  )
  .argument(
    "<source>",
    "published block slug, GitHub repository/directory URL, or local block directory"
  )
  .option("--target <id>", "package target id declared in deesse.json")
  .option("--name <name>", "name the new workspace app (defaults to the block's app name)")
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
