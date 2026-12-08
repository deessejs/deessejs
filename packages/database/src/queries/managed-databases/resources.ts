import { and, eq } from "drizzle-orm"

import { db } from "../../client.js"

import { githubProject } from "../../schema/github-app.js"

import { member, organization } from "../../schema/index.js"

import { managedDatabaseCredential, managedDatabaseOperation, managedDatabaseResource } from "../../schema/managed-databases.js"

export type ManagedDatabaseResourceRow = typeof managedDatabaseResource.$inferSelect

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
