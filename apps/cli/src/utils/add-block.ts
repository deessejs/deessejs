import type { Invocation } from "@/output/lifecycle.js"
import { readFile } from "node:fs/promises"
import { join, relative } from "node:path"
import { fromAsyncThrowable } from "@deessejs/fp"
import { detectPackageManager } from "@/utils/detect-pm.js"
import type { PackageManagerInfo } from "@/utils/detect-pm.js"
import { resolveAddSource } from "@/utils/add-source.js"
import { resolveAddTarget } from "@/utils/add-target.js"
import { createAddPlan } from "@/utils/add-plan.js"
import {
  BlockStateSchema,
  type AddOptions,
  type BlockState,
  type CreateAddPlanArgs,
} from "@/utils/add-types.js"
import { getInstallCommand } from "@/utils/detect-pm.js"
import { spawn } from "@/utils/spawn.js"
import {
  findPnpmWorkspace,
  readPnpmWorkspace,
  type PnpmWorkspace,
} from "@/utils/pnpm-workspace.js"

type AddInputs = {
  cwd: string
  source: Awaited<ReturnType<typeof resolveAddSource>>
  target?: Awaited<ReturnType<typeof resolveAddTarget>>
  workspaceApp?: { id: string; name: string; root: string; workspace: PnpmWorkspace }
  displayTarget: string
  packageManager: PackageManagerInfo
}

export type PreparedAdd = AddInputs & {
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

export type AddPlanSummary = ReturnType<typeof summarizePlan>
export type AddProgress =
  | { kind: "plan"; plan: AddPlanSummary; packageName: string }
  | { kind: "confirm"; writes: AddPlanSummary["writes"] }

export function previewPlan(
  ctx: Invocation<AddProgress>,
  prepared: PreparedAdd,
  target: string
) {
  const plan = summarizePlan(prepared, target)
  ctx.progress({
    kind: "plan",
    plan,
    packageName: prepared.target?.manifest.name ?? prepared.workspaceApp?.name ?? target,
  })
  return plan
}

export async function confirmChanges(
  ctx: Invocation<AddProgress>,
  plan: AddPlanSummary
) {
  ctx.progress({
    kind: "confirm",
    writes: plan.writes,
  })
  return confirmPlan()
}
export function addSuccessPayload(prepared: PreparedAdd, options: AddOptions) {
  return {
    ok: true,
    command: "add",
    applied: true,
    target: prepared.displayTarget,
    ...(prepared.workspaceApp
      ? {
          app: {
            name: prepared.workspaceApp.name,
            path: `${prepared.workspaceApp.root}/${prepared.workspaceApp.name}`,
          },
        }
      : {}),
    block: {
      name: prepared.source.descriptor.name,
      version: prepared.source.descriptor.version,
    },
    writes: summarizePlan(prepared, prepared.displayTarget).writes,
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
      ...(write.operations ? { operations: write.operations } : {}),
    })),
    manualSteps: prepared.plan.manualSteps,
  }
}

export async function resolveAddPlan(
  input: string,
  options: AddOptions
): Promise<PreparedAdd> {
  const cwd = process.cwd()
  const inputs = await resolveAddInputs(cwd, input, options)
  const statePath = join(inputs.cwd, ".deesse", "blocks.json")
  const state = await readState(statePath)
  const plan = await createAddPlan(
    buildPlanArguments(inputs, statePath, state)
  )
  return { ...inputs, statePath, plan }
}

function buildPlanArguments(
  inputs: AddInputs,
  statePath: string,
  state: BlockState
): CreateAddPlanArgs {
  const shared = {
    cwd: inputs.cwd,
    descriptor: inputs.source.descriptor,
    files: inputs.source.files,
    identity: inputs.source.identity,
    revision: inputs.source.revision,
    state,
    statePath,
    packageManager: inputs.packageManager,
  }
  if (inputs.workspaceApp) {
    return {
      ...shared,
      workspaceApp: inputs.workspaceApp,
    }
  }
  if (!inputs.target) throw new Error("A package target is required for this block.")
  return {
    ...shared,
    targetId: inputs.displayTarget,
    targetPath: inputs.target.path,
    targetManifest: inputs.target.manifest,
  }
}

async function resolveAddInputs(
  cwd: string,
  input: string,
  options: AddOptions
): Promise<AddInputs> {
  const source = await resolveAddSource(input, options.ref, options.organization)
  const workspaceRoot = await findPnpmWorkspace(cwd)
  const root = workspaceRoot ?? cwd
  const packageManager = detectPackageManager(root)
  if (!packageManager) throw new Error("No supported package manager detected.")
  const app = source.descriptor.install.workspaceApp
  if (app) {
    if (options.target)
      throw new Error("Workspace app blocks do not accept --target.")
    if (packageManager.pm !== "pnpm" || !workspaceRoot)
      throw new Error("Workspace app blocks require a pnpm workspace root.")
    const workspace = await readPnpmWorkspace(root)
    const name = options.name ?? app.defaultName
    return {
      cwd: root,
      source,
      workspaceApp: { id: app.id, name, root: app.root, workspace },
      displayTarget: `workspace app ${name}`,
      packageManager,
    }
  }
  if (options.name)
    throw new Error("--name is only supported by blocks that add a workspace app.")
  if (!options.target) throw new Error("Option --target is required for this block.")
  const target = await resolveAddTarget(root, options.target)
  return {
    cwd: root,
    source,
    target,
    displayTarget: options.target,
    packageManager,
  }
}

export async function installDependencies(
  prepared: PreparedAdd,
  shouldInstall = false
): Promise<void> {
  if (!shouldInstall) return
  const [command, ...args] = getInstallCommand(prepared.packageManager).split(
    " "
  )
  if (!command) throw new Error("Package manager install command is empty.")
  try {
    const exitCode = await spawn(command, args, {
      cwd: prepared.cwd,
      stdio: "pipe",
    })
    if (exitCode !== 0) throw new Error(`exited with code ${exitCode}`)
  } catch (error) {
    const detail = error instanceof Error ? ` ${error.message}` : ""
    throw new Error(
      `Block files were applied, but dependency installation failed.${detail} Run "${command} ${args.join(" ")}" from ${prepared.cwd} to finish installation.`
    )
  }
}
