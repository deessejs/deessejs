import { createManagedVercelProjectIntent, findManagedVercelProjectForProject, recordManagedVercelProject, setManagedVercelProjectState } from "@workspace/database/queries/managed-vercel-projects"
import { serverEnv } from "@workspace/env/server"
import { createVercelProjectAdapter, VercelProjectError, type VercelProjectDiagnostic } from "@/integrations/vercel/projects.js"

export type ManagedVercelDiagnostic = VercelProjectDiagnostic | {
  stage: "intent" | "provider" | "persistence"
  category: "internal"
}

export function readManagedVercelProject(input: {
  organizationId: string
  projectId: string
}) {
  return findManagedVercelProjectForProject(input)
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
    return { state: "ready", vercelTeamId: project.teamId, vercelProjectId: project.id }
  } catch (error) {
    const diagnostic = getFailureDiagnostic(error, operationStage)
    await persistFailureState(operationKey, error)
    return failureResult(error, diagnostic)
  }
}
