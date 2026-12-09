import { and, eq, inArray, lte, or } from "drizzle-orm"

import { db } from "../../client.js"

import { managedReleaseUploads } from "../../schema/index.js"

export type ManagedReleaseUploadRow = typeof managedReleaseUploads.$inferSelect

export async function findReleaseUploadByIdempotency(input: {
  userId: string
  idempotencyKey: string
}): Promise<ManagedReleaseUploadRow | null> {
  const [row] = await db.select().from(managedReleaseUploads).where(and(eq(managedReleaseUploads.createdBy, input.userId), eq(managedReleaseUploads.idempotencyKey, input.idempotencyKey))).limit(1)
  return row ?? null
}

export async function findReleaseUploadById(id: string): Promise<ManagedReleaseUploadRow | null> {
  const [row] = await db.select().from(managedReleaseUploads).where(eq(managedReleaseUploads.id, id)).limit(1)
  return row ?? null
}

export async function insertReleaseUploadAttempt(input: {
  id: string
  idempotencyKey: string
  requestFingerprint: string
  kind: "template" | "block"
  ownerType: "platform" | "organization"
  organizationId: string | null
  templateId: string | null
  blockPublicationId: string | null
  slug: string
  version: string
  digest: string
  descriptorDigest: string
  archiveSize: number
  stagedKey: string
  expiresAt: Date
  createdBy: string
}): Promise<boolean> {
  const [row] = await db.insert(managedReleaseUploads).values(input)
    .onConflictDoNothing({ target: [managedReleaseUploads.createdBy, managedReleaseUploads.idempotencyKey] })
    .returning({ id: managedReleaseUploads.id })
  return row !== undefined
}

export async function markReleaseUploadFailed(id: string): Promise<void> {
  await db.update(managedReleaseUploads).set({ state: "failed" }).where(and(eq(managedReleaseUploads.id, id), eq(managedReleaseUploads.state, "pending")))
}

export async function listManagedReleaseUploadCleanupCandidates(
  now: Date,
  limit: number
): Promise<Array<{ id: string }>> {
  return db
    .select({ id: managedReleaseUploads.id })
    .from(managedReleaseUploads)
    .where(or(
      eq(managedReleaseUploads.state, "expired"),
      and(eq(managedReleaseUploads.state, "pending"), lte(managedReleaseUploads.expiresAt, now))
    ))
    .limit(limit)
}

export async function markExpiredManagedReleaseUploads(input: {
  ids: string[]
  now: Date
}): Promise<void> {
  await db
    .update(managedReleaseUploads)
    .set({ state: "expired" })
    .where(and(
      inArray(managedReleaseUploads.id, input.ids),
      eq(managedReleaseUploads.state, "pending"),
      lte(managedReleaseUploads.expiresAt, input.now)
    ))
}

export async function listExpiredManagedReleaseUploads(
  ids: string[]
): Promise<Array<{ id: string; stagedKey: string }>> {
  return db
    .select({ id: managedReleaseUploads.id, stagedKey: managedReleaseUploads.stagedKey })
    .from(managedReleaseUploads)
    .where(and(
      inArray(managedReleaseUploads.id, ids),
      eq(managedReleaseUploads.state, "expired")
    ))
}

export async function deleteManagedReleaseUploads(ids: string[]): Promise<void> {
  await db
    .delete(managedReleaseUploads)
    .where(inArray(managedReleaseUploads.id, ids))
}
