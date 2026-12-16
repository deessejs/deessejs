import { randomUUID } from "node:crypto"
import {
  createManagedDatabaseOperation,
  findLatestManagedDatabaseOperation,
  findManagedDatabaseOperationByKey,
  findManagedDatabaseResourceById,
  recordManagedDatabaseAudit,
  updateManagedDatabaseOperation,
  updateManagedDatabaseResource,
  type ManagedDatabaseResource,
} from "@/managed-databases/persistence.js"
import { deleteNeonProject, neonProjectExists } from "@/managed-databases/neon.js"

export type ManagedDatabaseDeletionResult =
  | { kind: "pending" }
  | { kind: "access-denied" }
  | { kind: "failed" }
  | { kind: "deleted"; resource: ManagedDatabaseResource }

export async function deleteManagedDatabase(input: {
  resource: ManagedDatabaseResource
  userId: string
  idempotencyKey: string
}): Promise<ManagedDatabaseDeletionResult> {
  const { resource, userId, idempotencyKey } = input
  const restoreOperation = await findLatestManagedDatabaseOperation({ databaseId: resource.id, type: "restore" })
  const restoreRunning = restoreOperation?.status === "running" && resource.status === "provisioning"
  const restoreUncertain = restoreOperation?.status === "needs_reconciliation" && resource.status === "needs_reconciliation"
  if (restoreRunning || restoreUncertain) return { kind: "pending" }
  if (resource.status === "deleted_recoverable" || resource.status === "deleted") {
    return { kind: "deleted", resource }
  }
  if (!resource.providerProjectId) {
    await updateManagedDatabaseResource({ id: resource.id, values: { status: "needs_reconciliation", updatedAt: new Date() } })
    return { kind: "failed" }
  }

  const existingOperation = await findManagedDatabaseOperationByKey({ databaseId: resource.id, idempotencyKey })
  const operationId = existingOperation?.id ?? randomUUID()
  if (!existingOperation) {
    await createManagedDatabaseOperation({
      id: operationId,
      databaseId: resource.id,
      type: "delete",
      status: "running",
      idempotencyKey,
      requestedBy: userId,
    })
    await recordManagedDatabaseAudit({
      id: randomUUID(),
      databaseId: resource.id,
      actorId: userId,
      action: "delete",
    })
  } else {
    if (existingOperation.type !== "delete" || existingOperation.requestedBy !== userId) {
      return { kind: "access-denied" }
    }
    await updateManagedDatabaseOperation({
      id: operationId,
      values: { status: "running", errorCode: null, safeErrorSummary: null, updatedAt: new Date() },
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
        safeErrorSummary: "The Neon project may still exist. Retry deletion to reconcile it.",
        updatedAt: new Date(),
      },
    })
    return { kind: "failed" }
  }

  const deletedAt = new Date()
  const recoveryExpiresAt = new Date(deletedAt.getTime() + 7 * 24 * 60 * 60 * 1000)
  await updateManagedDatabaseResource({
    id: resource.id,
    values: { status: "deleted_recoverable", providerDeletedAt: deletedAt, recoveryExpiresAt, updatedAt: deletedAt },
  })
  await updateManagedDatabaseOperation({ id: operationId, values: { status: "succeeded", updatedAt: deletedAt } })
  const deleted = await findManagedDatabaseResourceById(resource.id)
  return deleted ? { kind: "deleted", resource: deleted } : { kind: "failed" }
}
