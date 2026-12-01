import { success, cancelled, type Invocation } from "../output/lifecycle.js"
import { readFile } from "node:fs/promises"
import { join, relative } from "node:path"
import { fromAsyncThrowable } from "@deessejs/fp"
import { detectPackageManager } from "./detect-pm.js"
import type { PackageManagerInfo } from "./detect-pm.js"
import { resolveAddSource } from "./add-source.js"
import { resolveAddTarget } from "./add-target.js"
import { createAddPlan } from "./add-plan.js"
import { applyAddPlan } from "./add-executor.js"
import {
  BlockStateSchema,
  type AddOptions,
  type BlockState,
  type CreateAddPlanArgs,
} from "./add-types.js"
import { getInstallCommand } from "./detect-pm.js"
import { spawn } from "./spawn.js"

type AddInputs = {
  cwd: string
  source: Awaited<ReturnType<typeof resolveAddSource>>
  target: Awaited<ReturnType<typeof resolveAddTarget>>
  packageManager: PackageManagerInfo
}

type PreparedAdd = AddInputs & {
  statePath: string
  plan: Awaited<ReturnType<typeof createAddPlan>>
}

async function readState(path: string): Promise<BlockState> {
  const result = await fromAsyncThrowable({
    onSuccess: async () =>
      BlockStateSchema.parse(JSON.parse(await readFile(path, "utf8"))),
    onError: (cause) => cause,
  })

  return result.match({
    ok: (state) => state,
    err: (cause) => {
      if (cause instanceof Error && "code" in cause && cause.code === "ENOENT")
        return { version: 1, installations: [] }

      throw new Error(
        "Cannot read valid .deesse/blocks.json installation state."
      )
    },
  })
}

type ConfirmationInput = {
  isTTY?: boolean
  once: (event: "data", listener: (value: Buffer) => void) => unknown
  pause: () => void
}

export function confirmPlan(
  input: ConfirmationInput = process.stdin,
  writePrompt: (message: string) => void = (message) => {
    process.stderr.write(message)
  }
): Promise<boolean> {
  if (!input.isTTY)
    throw new Error(
      "Confirmation requires a TTY. Use --yes to confirm noninteractive writes or --dry-run to preview without writing."
    )
  writePrompt("Apply this plan? [y/N] ")
  return new Promise((resolve) =>
    input.once("data", (value) => {
      input.pause()
      resolve(["y", "yes"].includes(String(value).trim().toLowerCase()))
    })
  )
}

type PlanSummary = ReturnType<typeof summarizePlan>
export type AddProgress =
  | { kind: "plan"; plan: PlanSummary; packageName: string }
  | { kind: "confirm"; count: number; target: string }

export async function runAddBlock(
  ctx: Invocation<AddProgress>,
  input: string,
  options: AddOptions
) {
  const prepared = await resolveAddPlan(input, options)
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
}
function previewPlan(
  ctx: Invocation<AddProgress>,
  prepared: PreparedAdd,
  target: string
) {
  const plan = summarizePlan(prepared, target)
  ctx.progress({
    kind: "plan",
    plan,
    packageName: prepared.target.manifest.name,
  })
  return plan
}

async function confirmChanges(ctx: Invocation<AddProgress>, plan: PlanSummary) {
  ctx.progress({
    kind: "confirm",
    count: plan.writes.length,
    target: plan.target,
  })
  return confirmPlan()
}
function addSuccessPayload(prepared: PreparedAdd, options: AddOptions) {
  return {
    ok: true,
    command: "add",
    applied: true,
    target: options.target,
    block: {
      name: prepared.source.descriptor.name,
      version: prepared.source.descriptor.version,
    },
    writes: summarizePlan(prepared, options.target).writes,
    dependenciesInstalled: !!options.install,
  }
}

function summarizePlan(prepared: PreparedAdd, targetId: string) {
  return {
    block: {
      name: prepared.source.descriptor.name,
      version: prepared.source.descriptor.version,
    },
    target: targetId,
    writes: prepared.plan.writes.map((write) => ({
      action: write.previous ? "update" : "create",
      path: relative(prepared.cwd, write.path),
    })),
    manualSteps: prepared.plan.manualSteps,
  }
}

async function resolveAddPlan(
  input: string,
  options: AddOptions
): Promise<PreparedAdd> {
  const cwd = process.cwd()
  const inputs = await resolveAddInputs(cwd, input, options)
  const statePath = join(cwd, ".deesse", "blocks.json")
  const state = await readState(statePath)
  const plan = await createAddPlan(
    buildPlanArguments(inputs, options.target, statePath, state)
  )
  return { ...inputs, statePath, plan }
}

function buildPlanArguments(
  inputs: AddInputs,
  targetId: string,
  statePath: string,
  state: BlockState
): CreateAddPlanArgs {
  return {
    cwd: inputs.cwd,
    targetId,
    targetPath: inputs.target.path,
    targetManifest: inputs.target.manifest,
    descriptor: inputs.source.descriptor,
    files: inputs.source.files,
    identity: inputs.source.identity,
    revision: inputs.source.revision,
    state,
    statePath,
    packageManager: inputs.packageManager,
  }
}

async function resolveAddInputs(
  cwd: string,
  input: string,
  options: AddOptions
): Promise<AddInputs> {
  const [source, target, packageManager] = await Promise.all([
    resolveAddSource(input, options.ref, options.organization),
    resolveAddTarget(cwd, options.target),
    Promise.resolve(detectPackageManager(cwd)),
  ])
  if (!packageManager) throw new Error("No supported package manager detected.")
  return { cwd, source, target, packageManager }
}

async function installDependencies(
  prepared: PreparedAdd,
  shouldInstall = false
): Promise<void> {
  if (!shouldInstall) return
  const [command, ...args] = getInstallCommand(prepared.packageManager).split(
    " "
  )
  if (!command) throw new Error("Package manager install command is empty.")
  await spawn(command, args, {
    cwd: prepared.cwd,
    stdio: "pipe",
  })
}
