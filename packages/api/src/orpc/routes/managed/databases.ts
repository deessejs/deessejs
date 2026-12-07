import { randomUUID } from "node:crypto"
import { z } from "zod"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { serverEnv } from "@workspace/env/server"

import {
  provisionNeonDatabase,
  grantMigrationPrivileges,
  retrieveDirectNeonUri,
  deleteNeonProject,
  NeonApiError,
  listDatabaseSchemas,
  listNeonBranchIds,
  listDatabaseTables,
  neonProjectExists,
  recoverNeonProject,
  selectDatabaseRows,
  findManagedDatabaseProjectAccess,
  findManagedDatabaseResource as getManagedDatabaseResource,
  findManagedDatabaseResourceById,
  listManagedDatabaseResources,
  updateManagedDatabaseResource,
  updateManagedDatabaseOperation,
  findManagedDatabaseOperationById,
  findManagedDatabaseOperationByIdempotencyKey,
  findManagedDatabaseCreateOperation,
  findLatestManagedDatabaseOperation,
  findManagedDatabaseOperationByKey,
  createManagedDatabaseIntent,
  createManagedDatabaseOperation,
  findManagedDatabaseCredential,
  listManagedDatabaseCredentials,
  upsertManagedDatabaseCredential,
  recordManagedDatabaseAudit,
  recordManagedDatabaseProviderProject,
  setManagedDatabaseStatus,
  setManagedDatabaseOperationStatus,
  setManagedDatabaseProvisioningNeedsReconciliation,
  findManagedDatabaseResourceAndOperation,
  latestManagedDatabaseOperationSummary,
  updateManagedDatabaseOperationClaim,
  expireManagedDatabaseRestore as expireManagedDatabaseRestoreRow,
  abandonManagedDatabaseRestore as abandonManagedDatabaseRestoreRow,
  claimManagedDatabaseRestore,
  completeManagedDatabaseRestore as completeManagedDatabaseRestoreRow,
  ManagedDatabaseRestoreCompletionConflictError,
  recordManagedDatabaseRestoreFailure as recordManagedDatabaseRestoreFailureRow,
  type ManagedDatabaseOperation,
  type ManagedDatabaseResource,
} from "@workspace/core/managed-databases"
import {
  decryptDatabaseUri,
  encryptDatabaseUri,
} from "@workspace/core/managed-databases"
import { base } from "../../base.js"
import { authGuard } from "../../auth-middleware.js"

const errors = {
  PROJECT_NOT_FOUND: { status: 404, message: "Project not found." },
  DATABASE_NOT_FOUND: { status: 404, message: "Database not found." },
  ACCESS_DENIED: {
    status: 403,
    message: "You cannot access this project or database.",
  },
  MANAGEMENT_REQUIRED: {
    status: 403,
    message: "A project maintainer or organization admin is required.",
  },
  DATABASES_NOT_CONFIGURED: {
    status: 503,
    message: "DS-managed databases are not configured yet.",
  },
  DATABASE_NAME_CONFLICT: {
    status: 409,
    message: "A database with this name already exists in this environment.",
  },
  DATABASE_PROVISIONING_FAILED: {
    status: 502,
    message:
      "Provisioning did not finish. Retry Create to resume using the existing Neon project.",
  },
  DATABASE_DELETE_FAILED: {
    status: 502,
    message:
      "The Neon project deletion could not be confirmed. Retry deletion to reconcile its status.",
  },
  DATABASE_RESTORE_FAILED: {
    status: 502,
    message:
      "The existing Neon project could not be restored and verified. Check its status before trying again.",
  },
  RECOVERY_EXPIRED: {
    status: 409,
    message: "The Neon project recovery window has expired.",
  },
  DATABASE_OPERATION_PENDING: {
    status: 409,
    message: "A database restore is still in progress or needs reconciliation.",
  },
}

async function projectAccess(userId: string, projectId: string) {
  return findManagedDatabaseProjectAccess({ userId, projectId })
}

function hasPostgresCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  )
}

async function authorizeProject(
  userId: string,
  projectId: string,
  requireManager = false
) {
  const project = await projectAccess(userId, projectId)
  if (!project) return null
  if (requireManager && !hasManagingRole(project.role)) return null
  return project
}

async function authorizeDatabase(
  userId: string,
  projectId: string,
  databaseId: string,
  requireManager = false
) {
  const project = await authorizeProject(userId, projectId, requireManager)
  if (!project) return null
  return getManagedDatabaseResource({ databaseId, projectId })
}

type ProvisioningInput = {
  id: string
  operationId: string
  projectId: string
  name: string
  regionId: string
  providerProjectId: string | null
  providerBranchId: string | null
  providerDatabaseName: string | null
  allowProviderCreate: boolean
}

async function provisionManagedDatabase(
  input: ProvisioningInput,
  fail: () => never
) {
  const now = new Date()
  await updateManagedDatabaseResource({ id: input.id, values: { status: "provisioning", updatedAt: now } })
  await updateManagedDatabaseOperation({ id: input.operationId, values: { status: "running", errorCode: null, safeErrorSummary: null, updatedAt: now } })

  try {
    const operation = await findManagedDatabaseOperationById(input.operationId)
    const ownerCredential = await findManagedDatabaseCredential({ databaseId: input.id, purpose: "owner" })
    const result = await provisionNeonDatabase({
      name: input.name,
      regionId: input.regionId,
      resourceId: input.id,
      allowCreate: input.allowProviderCreate,
      ...(input.providerProjectId
        ? {
            existing: {
              projectId: input.providerProjectId,
              branchId: input.providerBranchId ?? "",
              databaseName: input.providerDatabaseName ?? "neondb",
              ownerUri: ownerCredential
                ? decryptDatabaseUri(ownerCredential.encryptedUri)
                : "",
              ...(operation?.providerOperationId
                ? { operationId: operation.providerOperationId }
                : {}),
            },
          }
        : {}),
      onProjectCreated: async (created) => {
        await recordManagedDatabaseProviderProject({
          databaseId: input.id,
          operationId: input.operationId,
          projectId: created.projectId,
          branchId: created.branchId || null,
          databaseName: created.databaseName,
          ...(created.ownerUri ? { ownerCredential: { id: randomUUID(), encryptedUri: encryptDatabaseUri(created.ownerUri) } } : {}),
          ...(created.operationId ? { providerOperationId: created.operationId } : {}),
          updatedAt: new Date(),
        })
      },
    })
    const credentials = [
      { purpose: "owner", roleName: "provider-owner", uri: result.ownerUri },
      { purpose: "application", roleName: result.appRole, uri: result.appUri },
      { purpose: "application_unpooled", roleName: result.appRole, uri: result.appDirectUri },
      { purpose: "viewer", roleName: result.viewerRole, uri: result.viewerUri },
    ]
    for (const credential of credentials) {
      await upsertManagedDatabaseCredential({
        id: randomUUID(), databaseId: input.id, purpose: credential.purpose,
        roleName: credential.roleName, encryptedUri: encryptDatabaseUri(credential.uri),
      })
    }
    await setManagedDatabaseStatus({ databaseId: input.id, status: "ready", updatedAt: new Date() })
    await setManagedDatabaseOperationStatus({ operationId: input.operationId, status: "succeeded", updatedAt: new Date() })
  } catch {
    await setManagedDatabaseProvisioningNeedsReconciliation({ databaseId: input.id, operationId: input.operationId, updatedAt: new Date() })
    fail()
  }

  const { resource, operation } = await findManagedDatabaseResourceAndOperation({ databaseId: input.id, operationId: input.operationId })
  if (!resource || !operation) fail()
  return {
    database: safeDatabase(resource),
    operation: safeOperation(operation),
  }
}

async function findCreateOperation(idempotencyKey: string) {
  return findManagedDatabaseCreateOperation(idempotencyKey)
}

async function resumeCreateOperation(
  existing: NonNullable<Awaited<ReturnType<typeof findCreateOperation>>>,
  projectId: string,
  userId: string,
  failAccess: () => never,
  failProvisioning: () => never
) {
  if (
    existing.operation.type !== "create" ||
    existing.resource.projectId !== projectId ||
    existing.operation.requestedBy !== userId
  ) {
    failAccess()
  }
  if (existing.resource.status === "ready") {
    return {
      database: safeDatabase(existing.resource),
      operation: safeOperation(existing.operation),
    }
  }
  if (
    existing.resource.status !== "provisioning" &&
    existing.resource.status !== "needs_reconciliation"
  ) {
    return {
      database: safeDatabase(existing.resource),
      operation: safeOperation(existing.operation),
    }
  }
  return provisionManagedDatabase(
    {
      id: existing.resource.id,
      operationId: existing.operation.id,
      projectId: existing.resource.projectId,
      name: existing.resource.name,
      regionId: existing.resource.regionId,
      providerProjectId: existing.resource.providerProjectId,
      providerBranchId: existing.resource.providerBranchId,
      providerDatabaseName: existing.resource.providerDatabaseName,
      allowProviderCreate: false,
    },
    failProvisioning
  )
}

const databaseList = base
  .input(z.object({ projectId: z.string().uuid() }))
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    const project = await authorizeProject(context.user.id, input.projectId)
    if (!project) throw e.PROJECT_NOT_FOUND()
    const resources = await listManagedDatabaseResources(input.projectId)
    return {
      databases: resources.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
        providerDeletedAt: row.providerDeletedAt?.toISOString() ?? null,
        recoveryExpiresAt: row.recoveryExpiresAt?.toISOString() ?? null,
      })),
    }
  })

const createDatabase = base
  .input(
    z.object({
      projectId: z.string().uuid(),
      name: z
        .string()
        .trim()
        .min(1)
        .max(48)
        .regex(/^[A-Za-z0-9][A-Za-z0-9 _-]*$/),
      environment: z.enum(["development", "staging", "production"]),
      idempotencyKey: z.string().uuid(),
    })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    if (!serverEnv.NEON_API_KEY || !serverEnv.NEON_DATABASE_ENCRYPTION_KEY)
      throw e.DATABASES_NOT_CONFIGURED()
    const project = await authorizeProject(
      context.user.id,
      input.projectId,
      true
    )
    if (!project) throw e.MANAGEMENT_REQUIRED()

    const existing = await findCreateOperation(input.idempotencyKey)
    if (existing) {
      return resumeCreateOperation(
        existing,
        input.projectId,
        context.user.id,
        () => {
          throw e.ACCESS_DENIED()
        },
        () => {
          throw e.DATABASE_PROVISIONING_FAILED()
        }
      )
    }

    const id = randomUUID()
    const operationId = randomUUID()
    const now = new Date()
    try {
      await createManagedDatabaseIntent({
        resource: {
          id,
          projectId: input.projectId,
          environment: input.environment,
          name: input.name,
          regionId: serverEnv.NEON_DEFAULT_REGION,
          status: "provisioning",
          createdBy: context.user.id,
        },
        operation: {
          id: operationId,
          databaseId: id,
          type: "create",
          status: "running",
          idempotencyKey: input.idempotencyKey,
          requestedBy: context.user.id,
          createdAt: now,
          updatedAt: now,
        },
        audit: {
          id: randomUUID(),
          databaseId: id,
          actorId: context.user.id,
          action: "create",
        },
      })
    } catch (error) {
      if (!hasPostgresCode(error, "23505")) throw error
      const repeated = await findCreateOperation(input.idempotencyKey)
      if (repeated) {
        return resumeCreateOperation(
          repeated,
          input.projectId,
          context.user.id,
          () => {
            throw e.ACCESS_DENIED()
          },
          () => {
            throw e.DATABASE_PROVISIONING_FAILED()
          }
        )
      }
      throw e.DATABASE_NAME_CONFLICT()
    }

    return provisionManagedDatabase(
      {
        id,
        operationId,
        projectId: input.projectId,
        name: input.name,
        regionId: serverEnv.NEON_DEFAULT_REGION,
        providerProjectId: null,
        providerBranchId: null,
        providerDatabaseName: null,
        allowProviderCreate: true,
      },
      () => {
        throw e.DATABASE_PROVISIONING_FAILED()
      }
    )
  })

const deleteDatabase = base
  .input(
    z.object({
      projectId: z.string().uuid(),
      databaseId: z.string().uuid(),
      idempotencyKey: z.string().uuid(),
    })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    if (!serverEnv.NEON_API_KEY) throw e.DATABASES_NOT_CONFIGURED()
    const resource = await authorizeDatabase(
      context.user.id,
      input.projectId,
      input.databaseId,
      true
    )
    if (!resource) throw e.MANAGEMENT_REQUIRED()
    const restoreOperation = await findLatestManagedDatabaseOperation({ databaseId: resource.id, type: "restore" })
    const restoreRunning =
      restoreOperation?.status === "running" && resource.status === "provisioning"
    const restoreUncertain =
      restoreOperation?.status === "needs_reconciliation" &&
      resource.status === "needs_reconciliation"
    if (restoreRunning || restoreUncertain) {
      throw e.DATABASE_OPERATION_PENDING()
    }
    if (
      resource.status === "deleted_recoverable" ||
      resource.status === "deleted"
    ) {
      return { database: safeDatabase(resource) }
    }
    if (!resource.providerProjectId) {
      await updateManagedDatabaseResource({ id: resource.id, values: { status: "needs_reconciliation", updatedAt: new Date() } })
      throw e.DATABASE_DELETE_FAILED()
    }

    const existingOperation = await findManagedDatabaseOperationByKey({ databaseId: resource.id, idempotencyKey: input.idempotencyKey })
    const operationId = existingOperation?.id ?? randomUUID()
    if (!existingOperation) {
      await createManagedDatabaseOperation({
        id: operationId,
        databaseId: resource.id,
        type: "delete",
        status: "running",
        idempotencyKey: input.idempotencyKey,
        requestedBy: context.user.id,
      })
      await recordManagedDatabaseAudit({
        id: randomUUID(),
        databaseId: resource.id,
        actorId: context.user.id,
        action: "delete",
      })
    } else {
      if (
        existingOperation.type !== "delete" ||
        existingOperation.requestedBy !== context.user.id
      ) {
        throw e.ACCESS_DENIED()
      }
      await updateManagedDatabaseOperation({
        id: operationId,
        values: {
          status: "running",
          errorCode: null,
          safeErrorSummary: null,
          updatedAt: new Date(),
        },
      })
    }

    await updateManagedDatabaseResource({ id: resource.id, values: { status: "deleting", updatedAt: new Date() } })
    try {
      const exists = await neonProjectExists(resource.providerProjectId)
      if (exists) await deleteNeonProject(resource.providerProjectId)
    } catch {
      await updateManagedDatabaseOperation({
        id: operationId,
        values: {
          status: "needs_reconciliation",
          errorCode: "provider_delete_uncertain",
          safeErrorSummary:
            "The Neon project may still exist. Retry deletion to reconcile it.",
          updatedAt: new Date(),
        },
      })
      throw e.DATABASE_DELETE_FAILED()
    }

    const deletedAt = new Date()
    const recoveryExpiresAt = new Date(
      deletedAt.getTime() + 7 * 24 * 60 * 60 * 1000
    )
    await updateManagedDatabaseResource({ id: resource.id, values: {
        status: "deleted_recoverable",
        providerDeletedAt: deletedAt,
        recoveryExpiresAt,
        updatedAt: deletedAt,
      } })
    await updateManagedDatabaseOperation({ id: operationId, values: { status: "succeeded", updatedAt: deletedAt } })
    const deleted = await findManagedDatabaseResourceById(resource.id)
    if (!deleted) throw e.DATABASE_DELETE_FAILED()
    return { database: safeDatabase(deleted) }
  })

const retryProvisioning = base
  .input(
    z.object({
      projectId: z.string().uuid(),
      databaseId: z.string().uuid(),
    })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    if (!serverEnv.NEON_API_KEY || !serverEnv.NEON_DATABASE_ENCRYPTION_KEY)
      throw e.DATABASES_NOT_CONFIGURED()
    const resource = await authorizeDatabase(
      context.user.id,
      input.projectId,
      input.databaseId,
      true
    )
    if (!resource) throw e.MANAGEMENT_REQUIRED()
    if (resource.status === "ready") {
      const operation = await findLatestManagedDatabaseOperation({ databaseId: resource.id, type: "create" })
      if (!operation) throw e.DATABASE_NOT_FOUND()
      return {
        database: safeDatabase(resource),
        operation: safeOperation(operation),
      }
    }
    if (
      resource.status !== "needs_reconciliation" &&
      resource.status !== "provisioning"
    ) {
      throw e.DATABASE_NOT_FOUND()
    }
    const operation = await findLatestManagedDatabaseOperation({ databaseId: resource.id, type: "create" })
    if (!operation) throw e.DATABASE_NOT_FOUND()
    return provisionManagedDatabase(
      {
        id: resource.id,
        operationId: operation.id,
        projectId: resource.projectId,
        name: resource.name,
        regionId: resource.regionId,
        providerProjectId: resource.providerProjectId,
        providerBranchId: resource.providerBranchId,
        providerDatabaseName: resource.providerDatabaseName,
        allowProviderCreate: false,
      },
      () => {
        throw e.DATABASE_PROVISIONING_FAILED()
      }
    )
  })

type RestorePreparation = {
  operationId: string
  operation: ManagedDatabaseOperation | null
  claimUpdatedAt: Date
  recoveryExpired: boolean
}

class RestoreNeedsManualReconciliationError extends Error {}
class RestoreExpiredUncertainError extends RestoreNeedsManualReconciliationError {}
class RestoreClaimLostError extends Error {}

const MANAGED_DATABASE_RESTORE_LEASE_MS = 5 * 60 * 1000

function restorePostMayHaveBeenSubmitted(
  operation: ManagedDatabaseOperation | undefined
) {
  return operation !== undefined && operation.errorCode !== "restore_claimed"
}

function isManagedDatabaseRecoveryExpired(
  resource: ManagedDatabaseResource
) {
  return resource.recoveryExpiresAt === null || resource.recoveryExpiresAt.getTime() <= Date.now()
}

async function expireManagedDatabaseRestore(
  resource: ManagedDatabaseResource,
  userId: string,
  idempotencyKey: string,
  operation: ManagedDatabaseOperation | undefined
) {
  const operationId = operation?.id ?? randomUUID()
  try {
    const result = await expireManagedDatabaseRestoreRow({
      databaseId: resource.id,
      resourceStatus: resource.status,
      recoveryExpiresAt: resource.recoveryExpiresAt,
      ...(operation ? { operation: { id: operationId, status: operation.status, updatedAt: operation.updatedAt } } : {}),
      operationId,
      idempotencyKey,
      userId,
      expiredAt: new Date(),
      auditId: randomUUID(),
    })
    return result === "changed"
  } catch (error) {
    if (error instanceof Error && error.message === "Restore operation changed before expiry") return false
    throw error
  }
}

async function abandonStaleManagedDatabaseRestore(
  resource: ManagedDatabaseResource,
  operation: ManagedDatabaseOperation,
  staleBefore: Date
) {
  return abandonManagedDatabaseRestoreRow({
    databaseId: resource.id,
    operationId: operation.id,
    staleBefore,
    updatedAt: new Date(),
    wasSubmitted: operation.errorCode !== "restore_claimed",
  })
}

async function recoverAbandonedRestoreLease(
  resource: ManagedDatabaseResource,
  operation: ManagedDatabaseOperation,
  failPending: () => never
) {
  const staleBefore = new Date(Date.now() - MANAGED_DATABASE_RESTORE_LEASE_MS)
  if (operation.updatedAt >= staleBefore) return failPending()
  const abandoned = await abandonStaleManagedDatabaseRestore(resource, operation, staleBefore)
  if (!abandoned) return failPending()
  const refreshedResource = await findManagedDatabaseResourceById(resource.id)
  const refreshedOperation = await findManagedDatabaseOperationById(operation.id)
  return {
    resource: refreshedResource ?? failPending(),
    operation: refreshedOperation ?? failPending(),
  }
}

async function reconcileProvisioningRestore(
  resource: ManagedDatabaseResource,
  operation: ManagedDatabaseOperation | undefined,
  failPending: () => never
) {
  if (resource.status !== "provisioning") return { resource, operation }
  const runningRestore = operation?.status === "running" ? operation : failPending()
  return recoverAbandonedRestoreLease(resource, runningRestore, failPending)
}

async function failExpiredManagedDatabaseRestore(input: {
  resource: ManagedDatabaseResource
  userId: string
  idempotencyKey: string
  operation: ManagedDatabaseOperation | undefined
  fail: { pending: () => never; expired: () => never }
}): Promise<never> {
  const expired = await expireManagedDatabaseRestore(
    input.resource,
    input.userId,
    input.idempotencyKey,
    input.operation
  )
  if (!expired) input.fail.pending()
  input.fail.expired()
}

async function startManagedDatabaseRestore(input: {
  resource: ManagedDatabaseResource
  userId: string
  idempotencyKey: string
  fail: {
    denied: () => never
    expired: () => never
    missing: () => never
    management: () => never
    pending: () => never
  }
}): Promise<RestorePreparation> {
  const { userId, idempotencyKey, fail } = input
  let currentResource = input.resource
  const byKey = await findManagedDatabaseOperationByIdempotencyKey(idempotencyKey)
  if (byKey && (byKey.databaseId !== currentResource.id || byKey.type !== "restore" || byKey.requestedBy !== userId))
    fail.denied()
  let latestRestore = await findLatestManagedDatabaseOperation({ databaseId: currentResource.id, type: "restore" })
  if (latestRestore && latestRestore.requestedBy !== userId) fail.management()
  const reconciled = await reconcileProvisioningRestore(currentResource, latestRestore, fail.pending)
  currentResource = reconciled.resource
  latestRestore = reconciled.operation
  if (currentResource.status === "ready" && latestRestore) {
    return {
      operationId: latestRestore.id,
      operation: latestRestore,
      claimUpdatedAt: latestRestore.updatedAt,
      recoveryExpired: false,
    }
  }
  if (currentResource.status !== "deleted_recoverable" && currentResource.status !== "needs_reconciliation")
    fail.missing()
  if (currentResource.status === "needs_reconciliation" && !latestRestore) fail.missing()
  const operation = byKey ?? latestRestore
  const recoveryExpired = isManagedDatabaseRecoveryExpired(currentResource)
  if (recoveryExpired && !restorePostMayHaveBeenSubmitted(operation)) {
    await failExpiredManagedDatabaseRestore({
      resource: currentResource,
      userId,
      idempotencyKey,
      operation,
      fail,
    })
  }
  const operationId = operation?.id ?? randomUUID()
  const claimUpdatedAt = new Date()
  const claimed = await claimManagedDatabaseRestore({
    databaseId: currentResource.id,
    expectedStatus: currentResource.status,
    ...(operation ? { operation } : {}),
    operationId,
    idempotencyKey,
    userId,
    claimedAt: claimUpdatedAt,
    auditId: randomUUID(),
  })
  if (!claimed) fail.missing()
  return { operationId, operation: operation ?? null, claimUpdatedAt, recoveryExpired }
}

async function verifyManagedDatabaseRestore(
  resource: ManagedDatabaseResource,
  operation: RestorePreparation
) {
  if (!resource.providerProjectId || !resource.providerBranchId)
    throw new Error("Stored Neon project metadata is incomplete")
  const exists = await neonProjectExists(resource.providerProjectId)
  let restoredBranches = exists
    ? await listNeonBranchIds(resource.providerProjectId, resource.providerBranchId)
    : null
  if (!exists && operation.recoveryExpired) {
    throw new RestoreExpiredUncertainError(
      "The recovery window expired and Neon did not confirm the stored project is active"
    )
  }
  if (
    !exists &&
    operation.operation &&
    !["restore_claimed", "provider_retryable"].includes(
      operation.operation.errorCode ?? ""
    )
  ) {
    throw new RestoreNeedsManualReconciliationError(
      "Neon did not confirm the stored project is active after an uncertain recovery request"
    )
  }
  if (!exists) {
    const postStarted = await updateManagedDatabaseOperationClaim({
      operationId: operation.operationId,
      expectedUpdatedAt: operation.claimUpdatedAt,
      values: { errorCode: "restore_post_started", safeErrorSummary: null, updatedAt: new Date() },
    })
    if (!postStarted) {
      throw new RestoreClaimLostError("The restore claim changed before recovery could be submitted")
    }
    operation.claimUpdatedAt = postStarted.updatedAt
    restoredBranches = await recoverNeonProject(resource.providerProjectId)
  }
  if (!restoredBranches?.includes(resource.providerBranchId))
    throw new Error("The stored Neon branch was not present after recovery")

  const credentials = await listManagedDatabaseCredentials({ databaseId: resource.id, purposes: ["application", "application_unpooled"] })
  const runtimeCredential = credentials.find((credential) => credential.purpose === "application")
  const migrationCredential = credentials.find((credential) => credential.purpose === "application_unpooled")
  if (!runtimeCredential || !migrationCredential) throw new Error("Stored Neon connections are incomplete")
  await Promise.all([
    listDatabaseSchemas(decryptDatabaseUri(runtimeCredential.encryptedUri)),
    listDatabaseSchemas(decryptDatabaseUri(migrationCredential.encryptedUri)),
  ])
}

async function completeManagedDatabaseRestore(
  resource: ManagedDatabaseResource,
  preparation: RestorePreparation
) {
  const completedAt = new Date()
  const completed = await completeManagedDatabaseRestoreRow({
    databaseId: resource.id,
    operationId: preparation.operationId,
    claimUpdatedAt: preparation.claimUpdatedAt,
    completedAt,
  })
  if (!completed) return null
  return {
    database: safeDatabase(completed.resource),
    operation: safeOperation(completed.operation),
  }
}

async function recordManagedDatabaseRestoreFailure(
  resource: ManagedDatabaseResource,
  preparation: RestorePreparation,
  error: unknown
) {
  const retryable = error instanceof NeonApiError && (error.status === 423 || error.status === 503)
  const expiredUncertain = error instanceof RestoreExpiredUncertainError
  const manualReconciliation = error instanceof RestoreNeedsManualReconciliationError
  const errorCode = retryable
    ? "provider_retryable"
    : expiredUncertain
      ? "recovery_expired_uncertain"
    : manualReconciliation
      ? "manual_reconciliation"
      : "restore_needs_reconciliation"
  const safeErrorSummary = retryable
    ? "Neon is temporarily busy. Retry to continue recovery."
    : expiredUncertain
      ? "The recovery window expired and the mapped project is not active. Contact support to reconcile the existing project."
    : manualReconciliation
      ? "Neon could not confirm that the stored project is still recoverable. Check this exact project in Neon before retrying."
      : "Recovery could not be verified. DS will check the existing Neon project before another attempt."
  return recordManagedDatabaseRestoreFailureRow({
    databaseId: resource.id,
    operationId: preparation.operationId,
    claimUpdatedAt: preparation.claimUpdatedAt,
    failedAt: new Date(),
    errorCode,
    safeErrorSummary,
  })
}

const restoreDatabase = base
  .input(z.object({
    projectId: z.string().uuid(),
    databaseId: z.string().uuid(),
    idempotencyKey: z.string().uuid(),
  }))
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    if (!serverEnv.NEON_API_KEY || !serverEnv.NEON_DATABASE_ENCRYPTION_KEY)
      throw e.DATABASES_NOT_CONFIGURED()
    const resource = await authorizeDatabase(context.user.id, input.projectId, input.databaseId, true)
    if (!resource) throw e.MANAGEMENT_REQUIRED()
    if (!resource.providerProjectId || !resource.providerBranchId) throw e.DATABASE_RESTORE_FAILED()
    const preparation = await startManagedDatabaseRestore({
      resource,
      userId: context.user.id,
      idempotencyKey: input.idempotencyKey,
      fail: {
        denied: () => { throw e.ACCESS_DENIED() },
        expired: () => { throw e.RECOVERY_EXPIRED() },
        missing: () => { throw e.DATABASE_NOT_FOUND() },
        management: () => { throw e.MANAGEMENT_REQUIRED() },
        pending: () => { throw e.DATABASE_OPERATION_PENDING() },
      },
    })
    if (preparation.operation?.status === "succeeded" || resource.status === "ready") {
      if (!preparation.operation) throw e.DATABASE_RESTORE_FAILED()
      return { database: safeDatabase(resource), operation: safeOperation(preparation.operation) }
    }

    try {
      await verifyManagedDatabaseRestore(resource, preparation)
      let completed: Awaited<ReturnType<typeof completeManagedDatabaseRestore>>
      try {
        completed = await completeManagedDatabaseRestore(resource, preparation)
      } catch (error) {
        if (error instanceof ManagedDatabaseRestoreCompletionConflictError) throw new RestoreClaimLostError(error.message)
        throw error
      }
      if (!completed) throw new RestoreClaimLostError("The restore claim is no longer current")
      return completed
    } catch (error) {
      if (error instanceof RestoreClaimLostError) throw e.DATABASE_OPERATION_PENDING()
      const recorded = await recordManagedDatabaseRestoreFailure(resource, preparation, error)
      if (!recorded) throw e.DATABASE_OPERATION_PENDING()
      throw e.DATABASE_RESTORE_FAILED()
    }
  })

const getDatabase = base
  .input(
    z.object({ projectId: z.string().uuid(), databaseId: z.string().uuid() })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    const resource = await authorizeDatabase(
      context.user.id,
      input.projectId,
      input.databaseId
    )
    if (!resource) throw e.DATABASE_NOT_FOUND()
    const latestOperation = await latestManagedDatabaseOperationSummary(resource.id)
    return {
      database: {
        ...safeDatabase(resource),
        latestOperationType: latestOperation?.type ?? null,
        latestOperationErrorCode: latestOperation?.errorCode ?? null,
      },
    }
  })

const revealConnection = base
  .input(
    z.object({ projectId: z.string().uuid(), databaseId: z.string().uuid() })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    const resource = await authorizeDatabase(
      context.user.id,
      input.projectId,
      input.databaseId,
      true
    )
    if (!resource) throw e.MANAGEMENT_REQUIRED()
    if (resource.status !== "ready") throw e.DATABASE_NOT_FOUND()
    const credential = await findManagedDatabaseCredential({ databaseId: input.databaseId, purpose: "application" })
    if (!credential) throw e.DATABASE_NOT_FOUND()
    const ownerCredential = await findManagedDatabaseCredential({ databaseId: input.databaseId, purpose: "owner" })
    if (!ownerCredential) throw e.DATABASE_NOT_FOUND()
    await grantMigrationPrivileges(
      decryptDatabaseUri(ownerCredential.encryptedUri),
      resource.providerDatabaseName ?? "neondb",
      credential.roleName
    )
    let directCredential = await findManagedDatabaseCredential({ databaseId: input.databaseId, purpose: "application_unpooled" })
    if (!directCredential && resource.providerProjectId && resource.providerBranchId && resource.providerDatabaseName) {
      const uri = await retrieveDirectNeonUri({
        projectId: resource.providerProjectId,
        branchId: resource.providerBranchId,
        databaseName: resource.providerDatabaseName,
        roleName: credential.roleName,
        pooledUri: decryptDatabaseUri(credential.encryptedUri),
      })
      const stored = await upsertManagedDatabaseCredential({
        id: randomUUID(), databaseId: input.databaseId, purpose: "application_unpooled",
        roleName: credential.roleName, encryptedUri: encryptDatabaseUri(uri),
      })
      directCredential = stored
    }
    await recordManagedDatabaseAudit({
      id: randomUUID(),
      databaseId: input.databaseId,
      actorId: context.user.id,
      action: "connection.reveal",
    })
    return {
      runtime: { variableName: "DATABASE_URL", uri: decryptDatabaseUri(credential.encryptedUri) },
      migration: directCredential
        ? { variableName: "DATABASE_URL_UNPOOLED", uri: decryptDatabaseUri(directCredential.encryptedUri) }
        : null,
    }
  })

const listSchemas = base
  .input(
    z.object({ projectId: z.string().uuid(), databaseId: z.string().uuid() })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    const resource = await authorizeDatabase(
      context.user.id,
      input.projectId,
      input.databaseId
    )
    if (!resource) throw e.DATABASE_NOT_FOUND()
    if (resource.status !== "ready") throw e.DATABASE_NOT_FOUND()
    const uri = await viewerUri(input.databaseId)
    return { schemas: await listDatabaseSchemas(uri) }
  })

const listTables = base
  .input(
    z.object({
      projectId: z.string().uuid(),
      databaseId: z.string().uuid(),
      schema: z.string().min(1).max(63),
    })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    const resource = await authorizeDatabase(
      context.user.id,
      input.projectId,
      input.databaseId
    )
    if (!resource) throw e.DATABASE_NOT_FOUND()
    if (resource.status !== "ready") throw e.DATABASE_NOT_FOUND()
    return {
      tables: await listDatabaseTables(
        await viewerUri(input.databaseId),
        input.schema
      ),
    }
  })

const selectRows = base
  .input(
    z.object({
      projectId: z.string().uuid(),
      databaseId: z.string().uuid(),
      schema: z.string().min(1).max(63),
      table: z.string().min(1).max(63),
      page: z.number().int().min(0).max(100_000).default(0),
      pageSize: z.union([z.literal(25), z.literal(50), z.literal(100)]).default(50),
    })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    const resource = await authorizeDatabase(
      context.user.id,
      input.projectId,
      input.databaseId
    )
    if (!resource) throw e.DATABASE_NOT_FOUND()
    if (resource.status !== "ready") throw e.DATABASE_NOT_FOUND()
    return await selectDatabaseRows(
      await viewerUri(input.databaseId),
      input.schema,
      input.table,
      input.page,
      input.pageSize
    )
  })

async function viewerUri(databaseId: string) {
  const credential = await findManagedDatabaseCredential({ databaseId, purpose: "viewer" })
  if (!credential) throw new Error("Viewer connection unavailable")
  return decryptDatabaseUri(credential.encryptedUri)
}

function safeDatabase(resource: ManagedDatabaseResource) {
  return {
    id: resource.id,
    projectId: resource.projectId,
    name: resource.name,
    environment: resource.environment,
    regionId: resource.regionId,
    status: resource.status,
    createdAt: resource.createdAt.toISOString(),
    providerDeletedAt: resource.providerDeletedAt?.toISOString() ?? null,
    recoveryExpiresAt: resource.recoveryExpiresAt?.toISOString() ?? null,
    canDelete: Boolean(resource.providerProjectId),
  }
}

function safeOperation(
  operation: ManagedDatabaseOperation
) {
  return {
    id: operation.id,
    databaseId: operation.databaseId,
    type: operation.type,
    status: operation.status,
    errorCode: operation.errorCode,
    safeErrorSummary: operation.safeErrorSummary,
  }
}

export const managedDatabasesRouter = {
  list: databaseList,
  create: createDatabase,
  retry: retryProvisioning,
  delete: deleteDatabase,
  restore: restoreDatabase,
  get: getDatabase,
  revealConnection,
  listSchemas,
  listTables,
  selectRows,
}
