import {
  createManagedVercelProjectIntent,
  findManagedVercelProjectForProject,
  recordManagedVercelProject,
  setManagedVercelProjectState,
} from "@workspace/database/queries/managed-vercel-projects"
import { serverEnv } from "@workspace/env/server"
import {
  createVercelProjectAdapter,
  VercelProjectError,
  type VercelProjectDiagnostic,
} from "@/integrations/vercel/projects.js"
import {
  createVercelEnvironmentVariablesAdapter,
  VercelEnvironmentError,
  type VercelEnvironmentScope,
  type VercelEnvironmentVariableType,
} from "@/integrations/vercel/environment-variables.js"

export type ManagedVercelDiagnostic =
  | VercelProjectDiagnostic
  | {
      stage: "intent" | "provider" | "persistence"
      category: "internal"
    }

export function readManagedVercelProject(input: {
  organizationId: string
  projectId: string
}) {
  return findManagedVercelProjectForProject(input)
}

export type ManagedVercelEnvironmentFailure =
  | "unavailable"
  | "not_ready"
  | "scope_conflict"
  | "unsafe_public_secret"
  | "not_found"

export class ManagedVercelEnvironmentError extends Error {
  constructor(readonly failure: ManagedVercelEnvironmentFailure) {
    super("Managed project environment variable operation failed")
    this.name = "ManagedVercelEnvironmentError"
  }
}

type ManagedVercelEnvironmentProvider = ReturnType<
  typeof createVercelEnvironmentVariablesAdapter
>

async function resolveManagedVercelEnvironmentProvider(input: {
  organizationId: string
  projectId: string
}): Promise<{ provider: ManagedVercelEnvironmentProvider; projectId: string }> {
  const teamId = serverEnv.VERCEL_TEAM_ID
  if (!teamId || !serverEnv.VERCEL_API_TOKEN) {
    throw new ManagedVercelEnvironmentError("unavailable")
  }
  const managed = await findManagedVercelProjectForProject({
    organizationId: input.organizationId,
    projectId: input.projectId,
  })
  if (!managed || managed.state !== "ready" || !managed.vercelProjectId) {
    throw new ManagedVercelEnvironmentError("not_ready")
  }
  if (managed.vercelTeamId !== teamId) {
    throw new ManagedVercelEnvironmentError("unavailable")
  }
  return {
    provider: createVercelEnvironmentVariablesAdapter({
      token: serverEnv.VERCEL_API_TOKEN,
      teamId,
    }),
    projectId: managed.vercelProjectId,
  }
}

function mapVercelEnvironmentError(error: VercelEnvironmentError) {
  switch (error.diagnostic.category) {
    case "scope_conflict":
      return new ManagedVercelEnvironmentError("scope_conflict")
    case "not_found":
      return error.diagnostic.stage === "list"
        ? new ManagedVercelEnvironmentError("unavailable")
        : new ManagedVercelEnvironmentError("not_found")
    case "invalid_input":
      return new ManagedVercelEnvironmentError("unsafe_public_secret")
    default:
      return new ManagedVercelEnvironmentError("unavailable")
  }
}

async function withManagedVercelEnvironment<T>(
  input: { organizationId: string; projectId: string },
  operation: (
    provider: ManagedVercelEnvironmentProvider,
    vercelProjectId: string
  ) => Promise<T>
): Promise<T> {
  const { provider, projectId } =
    await resolveManagedVercelEnvironmentProvider(input)
  try {
    return await operation(provider, projectId)
  } catch (error) {
    throw error instanceof VercelEnvironmentError
      ? mapVercelEnvironmentError(error)
      : new ManagedVercelEnvironmentError("unavailable")
  }
}

export function listManagedVercelEnvironmentVariables(input: {
  organizationId: string
  projectId: string
  scope: VercelEnvironmentScope
}) {
  return withManagedVercelEnvironment(input, (provider, vercelProjectId) =>
    provider.list(vercelProjectId, input.scope)
  )
}

export function createManagedVercelEnvironmentVariable(input: {
  organizationId: string
  projectId: string
  scope: VercelEnvironmentScope
  key: string
  value: string
  type: VercelEnvironmentVariableType
}) {
  return withManagedVercelEnvironment(input, (provider, vercelProjectId) =>
    provider.create({ ...input, projectId: vercelProjectId })
  )
}

export function replaceManagedVercelEnvironmentVariable(input: {
  organizationId: string
  projectId: string
  scope: VercelEnvironmentScope
  id: string
  value: string
}) {
  return withManagedVercelEnvironment(input, (provider, vercelProjectId) =>
    provider.replace({ ...input, projectId: vercelProjectId })
  )
}

export function deleteManagedVercelEnvironmentVariable(input: {
  organizationId: string
  projectId: string
  scope: VercelEnvironmentScope
  id: string
}) {
  return withManagedVercelEnvironment(input, (provider, vercelProjectId) =>
    provider.remove({ ...input, projectId: vercelProjectId })
  )
}

export type ManagedVercelProvisioningResult =
  | { state: "ready"; vercelTeamId: string; vercelProjectId: string }
  | { state: "error"; diagnostic: ManagedVercelDiagnostic }
  | { state: "needs_reconciliation"; diagnostic?: ManagedVercelDiagnostic }

type ProvisioningStage = "intent" | "provider" | "persistence"

function isCollision(error: unknown): error is VercelProjectError {
  return error instanceof VercelProjectError && error.code === "collision"
}

function getFailureDiagnostic(
  error: unknown,
  stage: ProvisioningStage
): ManagedVercelDiagnostic {
  if (error instanceof VercelProjectError) return error.diagnostic
  return { stage, category: "internal" }
}

async function persistFailureState(
  operationKey: string,
  error: unknown
): Promise<void> {
  try {
    await setManagedVercelProjectState({
      id: operationKey,
      state: isCollision(error) ? "needs_reconciliation" : "provisioning",
      updatedAt: new Date(),
    })
  } catch {
    // The durable intent remains the source of truth for the next retry.
  }
}

function failureResult(
  error: unknown,
  diagnostic: ManagedVercelDiagnostic
): ManagedVercelProvisioningResult {
  return isCollision(error)
    ? { state: "needs_reconciliation", diagnostic }
    : { state: "error", diagnostic }
}

export async function provisionManagedVercelProject(input: {
  organizationId: string
  projectId: string
}): Promise<ManagedVercelProvisioningResult> {
  const teamId = serverEnv.VERCEL_TEAM_ID
  const adapter = createVercelProjectAdapter({
    ...(serverEnv.VERCEL_API_TOKEN
      ? { token: serverEnv.VERCEL_API_TOKEN }
      : {}),
    ...(teamId ? { teamId } : {}),
  })
  const now = new Date()
  const operationKey = `managed-vercel:${input.organizationId}:${input.projectId}`
  const name = `deesse-${input.projectId.toLowerCase()}`
  let operationStage: ProvisioningStage = "intent"

  try {
    if (!teamId) {
      throw new VercelProjectError("unconfigured", {
        stage: "identity",
        category: "unconfigured",
      })
    }
    const intent = await createManagedVercelProjectIntent({
      id: operationKey,
      organizationId: input.organizationId,
      projectId: input.projectId,
      vercelTeamId: teamId,
      operationKey,
      projectName: name,
      createRequestedAt: now,
    })
    if (intent.vercelTeamId !== teamId || intent.projectName !== name) {
      await setManagedVercelProjectState({
        id: intent.id,
        state: "needs_reconciliation",
        updatedAt: new Date(),
      })
      return {
        state: "needs_reconciliation",
        diagnostic: { stage: "intent", category: "internal" },
      }
    }
    if (intent.vercelProjectId) {
      return {
        state: "ready",
        vercelTeamId: intent.vercelTeamId,
        vercelProjectId: intent.vercelProjectId,
      }
    }
    if (intent.state === "needs_reconciliation") {
      return { state: "needs_reconciliation" }
    }
    operationStage = "provider"
    const project = await adapter.ensureEmptyProject({
      name: intent.projectName,
      createRequestedAt: intent.createRequestedAt,
    })
    operationStage = "persistence"
    await recordManagedVercelProject({
      id: intent.id,
      teamId: intent.vercelTeamId,
      projectId: project.id,
      updatedAt: new Date(),
    })
    return {
      state: "ready",
      vercelTeamId: project.teamId,
      vercelProjectId: project.id,
    }
  } catch (error) {
    const diagnostic = getFailureDiagnostic(error, operationStage)
    await persistFailureState(operationKey, error)
    return failureResult(error, diagnostic)
  }
}
