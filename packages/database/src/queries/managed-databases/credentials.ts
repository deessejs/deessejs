import { and, eq, inArray } from "drizzle-orm"

import { db } from "../../client.js"

import { managedDatabaseCredential } from "../../schema/managed-databases.js"

export type ManagedDatabaseCredentialRow = typeof managedDatabaseCredential.$inferSelect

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
