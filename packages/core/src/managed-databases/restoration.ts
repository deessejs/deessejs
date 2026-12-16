import { is } from "@deessejs/errors"
import {
  createManagedDatabaseRecoveryRequiresReconciliationError,
  createManagedDatabaseRestoreClaimLostError,
  CoreInternalError,
  ManagedDatabaseRecoveryRequiresReconciliationError,
  ManagedDatabaseRestoreClaimLostError,
  NeonProviderRequestFailedError,
} from "../errors/index.js"
import { randomUUID } from "node:crypto"
import {
  abandonManagedDatabaseRestore,
  claimManagedDatabaseRestore,
  completeManagedDatabaseRestore,
  expireManagedDatabaseRestore,
  findLatestManagedDatabaseOperation,
  findManagedDatabaseOperationById,
  findManagedDatabaseOperationByIdempotencyKey,
  findManagedDatabaseResourceById,
  listManagedDatabaseCredentials,
  ManagedDatabaseRestoreCompletionConflictError,
  recordManagedDatabaseRestoreFailure,
  updateManagedDatabaseOperationClaim,
  type ManagedDatabaseOperation,
  type ManagedDatabaseResource,
} from "./persistence.js"
import {
  listDatabaseSchemas,
  listNeonBranchIds,
  neonProjectExists,
  recoverNeonProject,
} from "./neon.js"
import { decryptDatabaseUri } from "./secrets.js"

type RestorePreparation = {
  operationId: string
  operation: ManagedDatabaseOperation | null
  claimUpdatedAt: Date
  recoveryExpired: boolean
}

type RestoreFailureKind = "denied" | "expired" | "failed" | "management" | "missing" | "pending"
class RestoreWorkflowError extends Error {
  constructor(readonly kind: RestoreFailureKind) { super(kind) }
}
class RestoreExpiredUncertainError extends Error {
  readonly failure = createManagedDatabaseRecoveryRequiresReconciliationError()
}

const restoreLeaseMs = 5 * 60 * 1000
const failRestore = (kind: RestoreFailureKind): never => { throw new RestoreWorkflowError(kind) }

function restorePostMayHaveBeenSubmitted(operation: ManagedDatabaseOperation | undefined) {
  return operation !== undefined && operation.errorCode !== "restore_claimed"
}

function recoveryExpired(resource: ManagedDatabaseResource) {
  return resource.recoveryExpiresAt === null || resource.recoveryExpiresAt.getTime() <= Date.now()
}

async function expireRestore(resource: ManagedDatabaseResource, userId: string, idempotencyKey: string, operation: ManagedDatabaseOperation | undefined) {
  const operationId = operation?.id ?? randomUUID()
  try {
    const result = await expireManagedDatabaseRestore({
      databaseId: resource.id,
      resourceStatus: resource.status,
      recoveryExpiresAt: resource.recoveryExpiresAt,
      ...(operation ? { operation: { id: operationId, status: operation.status, updatedAt: operation.updatedAt } } : {}),
      operationId,
      idempotencyKey,
      userId,
      expiredAt: new Date(),
      auditId: randomUUID(),
      errorCode: "recovery_expired",
      safeErrorSummary: "The Neon project recovery window has expired.",
    })
    return result === "changed"
  } catch (error) {
    if (error instanceof Error && error.message === "Restore operation changed before expiry") return false
    throw error
  }
}

async function abandonStaleRestore(resource: ManagedDatabaseResource, operation: ManagedDatabaseOperation, staleBefore: Date) {
  return abandonManagedDatabaseRestore({
    databaseId: resource.id,
    operationId: operation.id,
    staleBefore,
    updatedAt: new Date(),
    errorCode: operation.errorCode !== "restore_claimed" ? "restore_post_uncertain" : "restore_claimed",
    safeErrorSummary: operation.errorCode !== "restore_claimed"
      ? "The restore request may have been submitted. DS will check the existing Neon project without repeating the request."
      : "The restore claim expired before submission. DS will recheck the existing Neon project before continuing.",
  })
}

async function recoverAbandonedLease(resource: ManagedDatabaseResource, operation: ManagedDatabaseOperation) {
  const staleBefore = new Date(Date.now() - restoreLeaseMs)
  if (operation.updatedAt >= staleBefore) failRestore("pending")
  const abandoned = await abandonStaleRestore(resource, operation, staleBefore)
  if (!abandoned) failRestore("pending")
  const refreshedResource = await findManagedDatabaseResourceById(resource.id)
  const refreshedOperation = await findManagedDatabaseOperationById(operation.id)
  return {
    resource: refreshedResource ?? failRestore("pending"),
    operation: refreshedOperation ?? failRestore("pending"),
  }
}

async function reconcileProvisioningRestore(resource: ManagedDatabaseResource, operation: ManagedDatabaseOperation | undefined) {
  if (resource.status !== "provisioning") return { resource, operation }
  const runningRestore = operation?.status === "running" ? operation : failRestore("pending")
  return recoverAbandonedLease(resource, runningRestore)
}

async function loadRestoreState(resource: ManagedDatabaseResource, userId: string, idempotencyKey: string) {
  const byKey = await findManagedDatabaseOperationByIdempotencyKey(idempotencyKey)
  if (byKey && (byKey.databaseId !== resource.id || byKey.type !== "restore" || byKey.requestedBy !== userId)) failRestore("denied")
  const latestRestore = await findLatestManagedDatabaseOperation({ databaseId: resource.id, type: "restore" })
  if (latestRestore && latestRestore.requestedBy !== userId) failRestore("management")
  const reconciled = await reconcileProvisioningRestore(resource, latestRestore)
  return { resource: reconciled.resource, byKey, latestRestore: reconciled.operation }
}

async function claimRestore(resource: ManagedDatabaseResource, userId: string, idempotencyKey: string, byKey: ManagedDatabaseOperation | undefined, latestRestore: ManagedDatabaseOperation | undefined) {
  const currentResource = resource
  if (currentResource.status === "ready" && latestRestore) {
    return { operationId: latestRestore.id, operation: latestRestore, claimUpdatedAt: latestRestore.updatedAt, recoveryExpired: false }
  }
  if (currentResource.status !== "deleted_recoverable" && currentResource.status !== "needs_reconciliation") failRestore("missing")
  if (currentResource.status === "needs_reconciliation" && !latestRestore) failRestore("missing")
  const operation = byKey ?? latestRestore
  const expired = recoveryExpired(currentResource)
  if (expired && !restorePostMayHaveBeenSubmitted(operation)) {
    const changed = await expireRestore(currentResource, userId, idempotencyKey, operation)
    if (!changed) failRestore("pending")
    failRestore("expired")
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
    claimErrorCode: "restore_claimed",
    auditAction: "restore",
  })
  if (!claimed) failRestore("missing")
  return { operationId, operation: operation ?? null, claimUpdatedAt, recoveryExpired: expired }
}

async function startRestore(resource: ManagedDatabaseResource, userId: string, idempotencyKey: string) {
  const state = await loadRestoreState(resource, userId, idempotencyKey)
  return claimRestore(state.resource, userId, idempotencyKey, state.byKey, state.latestRestore)
}

async function verifyRestore(resource: ManagedDatabaseResource, preparation: RestorePreparation) {
  if (!resource.providerProjectId || !resource.providerBranchId) throw new CoreInternalError("Stored Neon project metadata is incomplete")
  const exists = await neonProjectExists(resource.providerProjectId)
  let restoredBranches = exists ? await listNeonBranchIds(resource.providerProjectId, resource.providerBranchId) : null
  if (!exists && preparation.recoveryExpired) throw new RestoreExpiredUncertainError("Recovery expired and project activity is unconfirmed")
  if (!exists && preparation.operation && !["restore_claimed", "provider_retryable"].includes(preparation.operation.errorCode ?? "")) {
    throw createManagedDatabaseRecoveryRequiresReconciliationError()
  }
  if (!exists) {
    const postStarted = await updateManagedDatabaseOperationClaim({
      operationId: preparation.operationId,
      expectedUpdatedAt: preparation.claimUpdatedAt,
      values: { errorCode: "restore_post_started", safeErrorSummary: null, updatedAt: new Date() },
    })
    if (!postStarted) throw createManagedDatabaseRestoreClaimLostError()
    preparation.claimUpdatedAt = postStarted.updatedAt
    restoredBranches = await recoverNeonProject(resource.providerProjectId)
  }
  if (!restoredBranches?.includes(resource.providerBranchId)) throw new CoreInternalError("The stored Neon branch was not present after recovery")
  const credentials = await listManagedDatabaseCredentials({ databaseId: resource.id, purposes: ["application", "application_unpooled"] })
  const runtimeCredential = credentials.find((credential) => credential.purpose === "application")
  const migrationCredential = credentials.find((credential) => credential.purpose === "application_unpooled")
  if (!runtimeCredential || !migrationCredential) throw new CoreInternalError("Stored Neon connections are incomplete")
  await Promise.all([
    listDatabaseSchemas(decryptDatabaseUri(runtimeCredential.encryptedUri)),
    listDatabaseSchemas(decryptDatabaseUri(migrationCredential.encryptedUri)),
  ])
}

async function recordRestoreFailure(resource: ManagedDatabaseResource, preparation: RestorePreparation, error: unknown) {
  const retryable = is(error, NeonProviderRequestFailedError) &&
    (error.fields.status === 423 || error.fields.status === 503)
  const expiredUncertain = error instanceof RestoreExpiredUncertainError
  const manualReconciliation = is(error, ManagedDatabaseRecoveryRequiresReconciliationError) ||
    (error instanceof RestoreExpiredUncertainError && is(error.failure, ManagedDatabaseRecoveryRequiresReconciliationError))
  const errorCode = retryable ? "provider_retryable" : expiredUncertain ? "recovery_expired_uncertain" : manualReconciliation ? "manual_reconciliation" : "restore_needs_reconciliation"
  const safeErrorSummary = retryable
    ? "Neon is temporarily busy. Retry to continue recovery."
    : expiredUncertain
      ? "The recovery window expired and the mapped project is not active. Contact support to reconcile the existing project."
      : manualReconciliation
        ? "Neon could not confirm that the stored project is still recoverable. Check this exact project in Neon before retrying."
        : "Recovery could not be verified. DS will check the existing Neon project before another attempt."
  return recordManagedDatabaseRestoreFailure({
    databaseId: resource.id,
    operationId: preparation.operationId,
    claimUpdatedAt: preparation.claimUpdatedAt,
    failedAt: new Date(),
    errorCode,
    safeErrorSummary,
  })
}

export type ManagedDatabaseRestoreResult =
  | { kind: RestoreFailureKind }
  | { kind: "restored"; resource: ManagedDatabaseResource; operation: ManagedDatabaseOperation }

async function runRestore(input: {
  resource: ManagedDatabaseResource
  userId: string
  idempotencyKey: string
}): Promise<ManagedDatabaseRestoreResult> {
  if (!input.resource.providerProjectId || !input.resource.providerBranchId) return { kind: "failed" }
  const preparation = await startRestore(input.resource, input.userId, input.idempotencyKey)
  const currentResource = input.resource
  if (preparation.operation?.status === "succeeded" || currentResource.status === "ready") {
    if (!preparation.operation) return { kind: "failed" }
    return { kind: "restored", resource: currentResource, operation: preparation.operation }
  }
  try {
    await verifyRestore(currentResource, preparation)
    let completed
    try {
      completed = await completeManagedDatabaseRestore({
        databaseId: currentResource.id,
        operationId: preparation.operationId,
        claimUpdatedAt: preparation.claimUpdatedAt,
        completedAt: new Date(),
      })
    } catch (error) {
      if (error instanceof ManagedDatabaseRestoreCompletionConflictError) throw createManagedDatabaseRestoreClaimLostError()
      throw error
    }
    if (!completed) throw createManagedDatabaseRestoreClaimLostError()
    return { kind: "restored", resource: completed.resource, operation: completed.operation }
  } catch (error) {
    if (is(error, ManagedDatabaseRestoreClaimLostError)) return { kind: "pending" }
    const recorded = await recordRestoreFailure(currentResource, preparation, error)
    return recorded ? { kind: "failed" } : { kind: "pending" }
  }
}

export async function restoreManagedDatabase(input: {
  resource: ManagedDatabaseResource
  userId: string
  idempotencyKey: string
}): Promise<ManagedDatabaseRestoreResult> {
  try {
    return await runRestore(input)
  } catch (error) {
    if (error instanceof RestoreWorkflowError) return { kind: error.kind }
    throw error
  }
}
