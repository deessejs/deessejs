import { findManagedDatabaseResourceById } from "@/queries/managed-databases/resources.js"
import { and, desc, eq } from "drizzle-orm"

import { db } from "@/client.js"

import { managedDatabaseAudit, managedDatabaseOperation, managedDatabaseResource } from "@/schema/managed-databases.js"

export type ManagedDatabaseOperationRow = typeof managedDatabaseOperation.$inferSelect

export async function updateManagedDatabaseOperation(input: {
  id: string
  values: Partial<typeof managedDatabaseOperation.$inferInsert>
}) {
  await db.update(managedDatabaseOperation).set(input.values).where(eq(managedDatabaseOperation.id, input.id))
}

export async function findManagedDatabaseOperationById(operationId: string) {
  const [row] = await db.select().from(managedDatabaseOperation).where(eq(managedDatabaseOperation.id, operationId)).limit(1)
  return row
}

export async function findManagedDatabaseOperationByIdempotencyKey(idempotencyKey: string) {
  const [row] = await db.select().from(managedDatabaseOperation).where(eq(managedDatabaseOperation.idempotencyKey, idempotencyKey)).limit(1)
  return row
}

export async function findManagedDatabaseCreateOperation(idempotencyKey: string) {
  const [row] = await db.select({ operation: managedDatabaseOperation, resource: managedDatabaseResource }).from(managedDatabaseOperation)
    .innerJoin(managedDatabaseResource, eq(managedDatabaseOperation.databaseId, managedDatabaseResource.id))
    .where(eq(managedDatabaseOperation.idempotencyKey, idempotencyKey)).limit(1)
  return row
}

export async function findLatestManagedDatabaseOperation(input: { databaseId: string; type?: string }) {
  const [row] = await db.select().from(managedDatabaseOperation).where(and(
    eq(managedDatabaseOperation.databaseId, input.databaseId),
    input.type ? eq(managedDatabaseOperation.type, input.type) : undefined
  )).orderBy(desc(managedDatabaseOperation.createdAt)).limit(1)
  return row
}

export async function findManagedDatabaseOperationByKey(input: { databaseId: string; idempotencyKey: string }) {
  const [row] = await db.select().from(managedDatabaseOperation).where(and(
    eq(managedDatabaseOperation.databaseId, input.databaseId),
    eq(managedDatabaseOperation.idempotencyKey, input.idempotencyKey)
  )).limit(1)
  return row
}

export async function createManagedDatabaseIntent(input: {
  resource: typeof managedDatabaseResource.$inferInsert
  operation: typeof managedDatabaseOperation.$inferInsert
  audit: typeof managedDatabaseAudit.$inferInsert
}): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.insert(managedDatabaseResource).values(input.resource)
    await tx.insert(managedDatabaseOperation).values(input.operation)
    await tx.insert(managedDatabaseAudit).values(input.audit)
  })
}

export async function recordManagedDatabaseAudit(input: { id: string; databaseId: string; actorId: string; action: string }) {
  await db.insert(managedDatabaseAudit).values(input)
}

export async function createManagedDatabaseOperation(input: typeof managedDatabaseOperation.$inferInsert): Promise<void> {
  await db.insert(managedDatabaseOperation).values(input)
}

export async function setManagedDatabaseOperationStatus(input: {
  operationId: string
  status: string
  errorCode?: string | null
  safeErrorSummary?: string | null
  updatedAt: Date
}) {
  await db.update(managedDatabaseOperation).set({
    status: input.status,
    ...(input.errorCode !== undefined ? { errorCode: input.errorCode } : {}),
    ...(input.safeErrorSummary !== undefined ? { safeErrorSummary: input.safeErrorSummary } : {}),
    updatedAt: input.updatedAt,
  }).where(eq(managedDatabaseOperation.id, input.operationId))
}

export async function setManagedDatabaseProvisioningNeedsReconciliation(input: { databaseId: string; operationId: string; errorCode: string; safeErrorSummary: string; updatedAt: Date }) {
  await db.update(managedDatabaseResource).set({ status: "needs_reconciliation", updatedAt: input.updatedAt }).where(eq(managedDatabaseResource.id, input.databaseId))
  await db.update(managedDatabaseOperation).set({ status: "needs_reconciliation", errorCode: input.errorCode, safeErrorSummary: input.safeErrorSummary, updatedAt: input.updatedAt }).where(eq(managedDatabaseOperation.id, input.operationId))
}

export async function findManagedDatabaseResourceAndOperation(input: { databaseId: string; operationId: string }) {
  const resource = await findManagedDatabaseResourceById(input.databaseId)
  const operation = await findManagedDatabaseOperationById(input.operationId)
  return { resource, operation }
}

export async function latestManagedDatabaseOperationSummary(databaseId: string) {
  const [row] = await db.select({ type: managedDatabaseOperation.type, errorCode: managedDatabaseOperation.errorCode }).from(managedDatabaseOperation)
    .where(eq(managedDatabaseOperation.databaseId, databaseId)).orderBy(desc(managedDatabaseOperation.createdAt)).limit(1)
  return row
}

export async function updateManagedDatabaseOperationClaim(input: { operationId: string; expectedUpdatedAt: Date; values: Partial<typeof managedDatabaseOperation.$inferInsert> }) {
  const [row] = await db.update(managedDatabaseOperation).set(input.values).where(and(
    eq(managedDatabaseOperation.id, input.operationId),
    eq(managedDatabaseOperation.status, "running"),
    eq(managedDatabaseOperation.updatedAt, input.expectedUpdatedAt)
  )).returning({ id: managedDatabaseOperation.id, updatedAt: managedDatabaseOperation.updatedAt })
  return row ?? null
}
