import { and, desc, eq, inArray, isNull, lt } from "drizzle-orm"
import { db } from "../client.js"
import { githubProject } from "../schema/github-app.js"
import { member, organization } from "../schema/index.js"
import { managedDatabaseAudit, managedDatabaseCredential, managedDatabaseOperation, managedDatabaseResource } from "../schema/managed-databases.js"

export type ManagedDatabaseResourceRow = typeof managedDatabaseResource.$inferSelect
export type ManagedDatabaseOperationRow = typeof managedDatabaseOperation.$inferSelect
export type ManagedDatabaseCredentialRow = typeof managedDatabaseCredential.$inferSelect
export class ManagedDatabaseRestoreCompletionConflictError extends Error {}

export async function findManagedDatabaseProjectAccess(input: { userId: string; projectId: string }) {
  const [row] = await db.select({ id: githubProject.id, organizationId: githubProject.organizationId, role: member.role, name: githubProject.repositoryFullName })
    .from(githubProject).innerJoin(organization, eq(githubProject.organizationId, organization.id))
    .innerJoin(member, and(eq(member.organizationId, organization.id), eq(member.userId, input.userId)))
    .where(eq(githubProject.id, input.projectId)).limit(1)
  return row ?? null
}

export async function findManagedDatabaseResource(input: { databaseId: string; projectId: string }) {
  const [row] = await db.select().from(managedDatabaseResource).where(and(eq(managedDatabaseResource.id, input.databaseId), eq(managedDatabaseResource.projectId, input.projectId))).limit(1)
  return row ?? null
}

export async function findManagedDatabaseResourceById(databaseId: string) {
  const [row] = await db.select().from(managedDatabaseResource).where(eq(managedDatabaseResource.id, databaseId)).limit(1)
  return row ?? null
}

export async function listManagedDatabaseResourceRows(projectId: string) {
  return db.select({
    id: managedDatabaseResource.id,
    name: managedDatabaseResource.name,
    environment: managedDatabaseResource.environment,
    regionId: managedDatabaseResource.regionId,
    status: managedDatabaseResource.status,
    providerDeletedAt: managedDatabaseResource.providerDeletedAt,
    recoveryExpiresAt: managedDatabaseResource.recoveryExpiresAt,
    createdAt: managedDatabaseResource.createdAt,
  }).from(managedDatabaseResource).where(eq(managedDatabaseResource.projectId, projectId))
}

export async function updateManagedDatabaseResource(input: {
  id: string
  values: Partial<typeof managedDatabaseResource.$inferInsert>
}) {
  await db.update(managedDatabaseResource).set(input.values).where(eq(managedDatabaseResource.id, input.id))
}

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

export async function getManagedDatabaseCredential(input: { databaseId: string; purpose: string }) {
  const [row] = await db.select().from(managedDatabaseCredential).where(and(
    eq(managedDatabaseCredential.databaseId, input.databaseId),
    eq(managedDatabaseCredential.purpose, input.purpose)
  )).limit(1)
  return row
}

export async function listManagedDatabaseCredentials(input: { databaseId: string; purposes: string[] }) {
  return db.select().from(managedDatabaseCredential).where(and(
    eq(managedDatabaseCredential.databaseId, input.databaseId),
    inArray(managedDatabaseCredential.purpose, input.purposes)
  ))
}

export async function upsertManagedDatabaseCredential(input: {
  id: string
  databaseId: string
  purpose: string
  roleName: string
  encryptedUri: string
}) {
  const [row] = await db.insert(managedDatabaseCredential).values(input).onConflictDoUpdate({
    target: [managedDatabaseCredential.databaseId, managedDatabaseCredential.purpose],
    set: { roleName: input.roleName, encryptedUri: input.encryptedUri },
  }).returning()
  return row
}

export async function recordManagedDatabaseAudit(input: { id: string; databaseId: string; actorId: string; action: string }) {
  await db.insert(managedDatabaseAudit).values(input)
}

export async function createManagedDatabaseOperation(input: typeof managedDatabaseOperation.$inferInsert): Promise<void> {
  await db.insert(managedDatabaseOperation).values(input)
}

export async function recordManagedDatabaseProviderProject(input: {
  databaseId: string
  operationId: string
  projectId: string
  branchId: string | null
  databaseName: string
  ownerCredential?: { id: string; encryptedUri: string }
  providerOperationId?: string
  updatedAt: Date
}): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.update(managedDatabaseResource).set({
      providerProjectId: input.projectId,
      providerBranchId: input.branchId,
      providerDatabaseName: input.databaseName,
      updatedAt: input.updatedAt,
    }).where(eq(managedDatabaseResource.id, input.databaseId))
    if (input.ownerCredential) await tx.insert(managedDatabaseCredential).values({
      id: input.ownerCredential.id,
      databaseId: input.databaseId,
      purpose: "owner",
      roleName: "provider-owner",
      encryptedUri: input.ownerCredential.encryptedUri,
    }).onConflictDoUpdate({
      target: [managedDatabaseCredential.databaseId, managedDatabaseCredential.purpose],
      set: { roleName: "provider-owner", encryptedUri: input.ownerCredential.encryptedUri },
    })
    if (input.providerOperationId) await tx.update(managedDatabaseOperation).set({
      providerOperationId: input.providerOperationId,
      updatedAt: input.updatedAt,
    }).where(eq(managedDatabaseOperation.id, input.operationId))
  })
}

export async function setManagedDatabaseStatus(input: { databaseId: string; status: string; updatedAt: Date }) {
  await db.update(managedDatabaseResource).set({ status: input.status, updatedAt: input.updatedAt }).where(eq(managedDatabaseResource.id, input.databaseId))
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

export async function setManagedDatabaseProvisioningNeedsReconciliation(input: { databaseId: string; operationId: string; updatedAt: Date }) {
  await db.update(managedDatabaseResource).set({ status: "needs_reconciliation", updatedAt: input.updatedAt }).where(eq(managedDatabaseResource.id, input.databaseId))
  await db.update(managedDatabaseOperation).set({ status: "needs_reconciliation", errorCode: "provisioning_uncertain", safeErrorSummary: "Retry Create to resume this Neon project.", updatedAt: input.updatedAt }).where(eq(managedDatabaseOperation.id, input.operationId))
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
        status: "failed", errorCode: "recovery_expired", safeErrorSummary: "The Neon project recovery window has expired.", updatedAt: input.expiredAt,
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
        errorCode: "recovery_expired", safeErrorSummary: "The Neon project recovery window has expired.",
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
  wasSubmitted: boolean
}): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [operation] = await tx.update(managedDatabaseOperation).set({
      status: "needs_reconciliation",
      errorCode: input.wasSubmitted ? "restore_post_uncertain" : "restore_claimed",
      safeErrorSummary: input.wasSubmitted
        ? "The restore request may have been submitted. DS will check the existing Neon project without repeating the request."
        : "The restore claim expired before submission. DS will recheck the existing Neon project before continuing.",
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
}): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [resource] = await tx.update(managedDatabaseResource).set({ status: "provisioning", updatedAt: input.claimedAt }).where(and(
      eq(managedDatabaseResource.id, input.databaseId), eq(managedDatabaseResource.status, input.expectedStatus)
    )).returning({ id: managedDatabaseResource.id })
    if (!resource) return false
    if (!input.operation) {
      await tx.insert(managedDatabaseOperation).values({
        id: input.operationId, databaseId: input.databaseId, type: "restore", status: "running",
        idempotencyKey: input.idempotencyKey, requestedBy: input.userId, errorCode: "restore_claimed",
        createdAt: input.claimedAt, updatedAt: input.claimedAt,
      })
      await tx.insert(managedDatabaseAudit).values({ id: input.auditId, databaseId: input.databaseId, actorId: input.userId, action: "restore" })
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
