import { and, desc, eq, inArray, lte, or } from "drizzle-orm"
import { db } from "../client.js"
import { managedReleaseUploads, managedReleases } from "../schema/index.js"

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

export async function listReadyManagedTemplateReleases(templateIds: string[]) {
  return db
    .select({
      templateId: managedReleases.templateId,
      previewKey: managedReleases.previewKey,
      createdAt: managedReleases.createdAt,
    })
    .from(managedReleases)
    .where(and(
      inArray(managedReleases.templateId, templateIds),
      eq(managedReleases.kind, "template"),
      eq(managedReleases.status, "ready")
    ))
    .orderBy(desc(managedReleases.createdAt))
}
