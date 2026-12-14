import type { ManagedDatabaseResourceRow } from "@/queries/managed-databases/resources.js"
import type { ManagedDatabaseOperationRow } from "@/queries/managed-databases/operations.js"
import { and, eq, isNull, lt } from "drizzle-orm"

import { db } from "@/client.js"

import { managedDatabaseAudit, managedDatabaseOperation, managedDatabaseResource } from "@/schema/managed-databases.js"

export class ManagedDatabaseRestoreCompletionConflictError extends Error {}

export async function expireManagedDatabaseRestore(input: {
  databaseId: string
  resourceStatus: string
  recoveryExpiresAt: Date | null
  operation?: { id: string; status: string; updatedAt: Date }
  operationId: string
  idempotencyKey: string
  userId: string
  expiredAt: Date
  auditId: string
  errorCode: string
  safeErrorSummary: string
}): Promise<"changed" | "stale"> {
  return db.transaction(async (tx) => {
    const expiry = input.recoveryExpiresAt === null
      ? isNull(managedDatabaseResource.recoveryExpiresAt)
      : eq(managedDatabaseResource.recoveryExpiresAt, input.recoveryExpiresAt)
    const [resource] = await tx.update(managedDatabaseResource).set({ status: "deleted", updatedAt: input.expiredAt }).where(and(
      eq(managedDatabaseResource.id, input.databaseId), eq(managedDatabaseResource.status, input.resourceStatus), expiry
    )).returning({ id: managedDatabaseResource.id })
    if (!resource) return "stale"
    if (input.operation) {
      const [operation] = await tx.update(managedDatabaseOperation).set({
        status: "failed", errorCode: input.errorCode, safeErrorSummary: input.safeErrorSummary, updatedAt: input.expiredAt,
      }).where(and(
        eq(managedDatabaseOperation.id, input.operation.id),
        eq(managedDatabaseOperation.status, input.operation.status),
        eq(managedDatabaseOperation.updatedAt, input.operation.updatedAt)
      )).returning({ id: managedDatabaseOperation.id })
      if (!operation) throw new Error("Restore operation changed before expiry")
    } else {
      await tx.insert(managedDatabaseOperation).values({
        id: input.operationId, databaseId: input.databaseId, type: "restore", status: "failed",
        idempotencyKey: input.idempotencyKey, requestedBy: input.userId,
        errorCode: input.errorCode, safeErrorSummary: input.safeErrorSummary,
        createdAt: input.expiredAt, updatedAt: input.expiredAt,
      })
      await tx.insert(managedDatabaseAudit).values({ id: input.auditId, databaseId: input.databaseId, actorId: input.userId, action: "restore" })
    }
    return "changed"
  })
}

export async function abandonManagedDatabaseRestore(input: {
  databaseId: string
  operationId: string
  staleBefore: Date
  updatedAt: Date
  errorCode: string
  safeErrorSummary: string
}): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [operation] = await tx.update(managedDatabaseOperation).set({
      status: "needs_reconciliation",
      errorCode: input.errorCode,
      safeErrorSummary: input.safeErrorSummary,
      updatedAt: input.updatedAt,
    }).where(and(
      eq(managedDatabaseOperation.id, input.operationId),
      eq(managedDatabaseOperation.status, "running"),
      lt(managedDatabaseOperation.updatedAt, input.staleBefore)
    )).returning({ id: managedDatabaseOperation.id })
    if (!operation) return false
    const [resource] = await tx.update(managedDatabaseResource).set({ status: "needs_reconciliation", updatedAt: input.updatedAt }).where(and(
      eq(managedDatabaseResource.id, input.databaseId), eq(managedDatabaseResource.status, "provisioning")
    )).returning({ id: managedDatabaseResource.id })
    if (!resource) throw new Error("Could not release the abandoned restore claim")
    return true
  })
}

export async function claimManagedDatabaseRestore(input: {
  databaseId: string
  expectedStatus: string
  operation?: { id: string; databaseId: string; type: string; status: string; idempotencyKey: string; requestedBy: string; errorCode: string | null; createdAt: Date; updatedAt: Date; providerOperationId: string | null; safeErrorSummary: string | null }
  operationId: string
  idempotencyKey: string
  userId: string
  claimedAt: Date
  auditId: string
  claimErrorCode: string
  auditAction: string
}): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [resource] = await tx.update(managedDatabaseResource).set({ status: "provisioning", updatedAt: input.claimedAt }).where(and(
      eq(managedDatabaseResource.id, input.databaseId), eq(managedDatabaseResource.status, input.expectedStatus)
    )).returning({ id: managedDatabaseResource.id })
    if (!resource) return false
    if (!input.operation) {
      await tx.insert(managedDatabaseOperation).values({
        id: input.operationId, databaseId: input.databaseId, type: "restore", status: "running",
        idempotencyKey: input.idempotencyKey, requestedBy: input.userId, errorCode: input.claimErrorCode,
        createdAt: input.claimedAt, updatedAt: input.claimedAt,
      })
      await tx.insert(managedDatabaseAudit).values({ id: input.auditId, databaseId: input.databaseId, actorId: input.userId, action: input.auditAction })
    } else {
      await tx.update(managedDatabaseOperation).set({ status: "running", safeErrorSummary: null, updatedAt: input.claimedAt }).where(eq(managedDatabaseOperation.id, input.operationId))
    }
    return true
  })
}

export async function completeManagedDatabaseRestore(input: {
  databaseId: string
  operationId: string
  claimUpdatedAt: Date
  completedAt: Date
}): Promise<{ resource: ManagedDatabaseResourceRow; operation: ManagedDatabaseOperationRow } | null> {
  return db.transaction(async (tx) => {
    const [operation] = await tx.update(managedDatabaseOperation).set({ status: "succeeded", errorCode: null, safeErrorSummary: null, updatedAt: input.completedAt }).where(and(
      eq(managedDatabaseOperation.id, input.operationId), eq(managedDatabaseOperation.status, "running"), eq(managedDatabaseOperation.updatedAt, input.claimUpdatedAt)
    )).returning()
    if (!operation) return null
    const [resource] = await tx.update(managedDatabaseResource).set({ status: "ready", providerDeletedAt: null, recoveryExpiresAt: null, updatedAt: input.completedAt }).where(and(
      eq(managedDatabaseResource.id, input.databaseId), eq(managedDatabaseResource.status, "provisioning")
    )).returning()
    if (!resource) throw new ManagedDatabaseRestoreCompletionConflictError("The restore resource changed before completion")
    return { resource, operation }
  })
}

export async function recordManagedDatabaseRestoreFailure(input: {
  databaseId: string
  operationId: string
  claimUpdatedAt: Date
  failedAt: Date
  errorCode: string
  safeErrorSummary: string
}): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [operation] = await tx.update(managedDatabaseOperation).set({ status: "needs_reconciliation", errorCode: input.errorCode, safeErrorSummary: input.safeErrorSummary, updatedAt: input.failedAt }).where(and(
      eq(managedDatabaseOperation.id, input.operationId), eq(managedDatabaseOperation.status, "running"), eq(managedDatabaseOperation.updatedAt, input.claimUpdatedAt)
    )).returning({ id: managedDatabaseOperation.id })
    if (!operation) return false
    const [resource] = await tx.update(managedDatabaseResource).set({ status: "needs_reconciliation", updatedAt: input.failedAt }).where(and(
      eq(managedDatabaseResource.id, input.databaseId), eq(managedDatabaseResource.status, "provisioning")
    )).returning({ id: managedDatabaseResource.id })
    if (!resource) throw new Error("The restore resource changed before failure was recorded")
    return true
  })
}
