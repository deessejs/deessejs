import { and, asc, eq, lte } from "drizzle-orm"

import { db } from "../../client.js"

import { storageObjects, storageUploads } from "../../schema/index.js"

export async function markAvatarUploadForCleanup(input: { uploadId: string; objectId: string; cleanupAfter: Date }): Promise<void> {
  await db.update(storageUploads).set({ state: "delete_pending", cleanupAfter: input.cleanupAfter }).where(eq(storageUploads.id, input.uploadId))
  await db.update(storageObjects).set({ state: "delete_pending", cleanupAfter: input.cleanupAfter }).where(eq(storageObjects.id, input.objectId))
}

export async function listExpiredAvatarUploads(now: Date, limit: number) {
  return db.select({ id: storageUploads.id, objectId: storageUploads.objectId, stagedKey: storageUploads.stagedKey, state: storageUploads.state }).from(storageUploads).where(lte(storageUploads.cleanupAfter, now)).orderBy(asc(storageUploads.cleanupAfter), asc(storageUploads.id)).limit(limit)
}

export async function deleteAvatarUploadRow(uploadId: string): Promise<void> {
  await db.delete(storageUploads).where(eq(storageUploads.id, uploadId))
}

export async function markAvatarObjectForCleanupNow(objectId: string, now: Date): Promise<void> {
  await db.update(storageObjects).set({ state: "delete_pending", cleanupAfter: now }).where(eq(storageObjects.id, objectId))
}

export async function listExpiredAvatarObjects(now: Date, limit: number) {
  return db.select({ id: storageObjects.id, objectKey: storageObjects.objectKey }).from(storageObjects).where(and(
    eq(storageObjects.state, "delete_pending"), lte(storageObjects.cleanupAfter, now)
  )).orderBy(asc(storageObjects.cleanupAfter), asc(storageObjects.id)).limit(limit)
}
