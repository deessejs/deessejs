import { and, eq, isNull } from "drizzle-orm"

import { db } from "../../client.js"

import { storageObjects, storageUploads } from "../../schema/index.js"

export type AvatarUploadRow = typeof storageUploads.$inferSelect

export async function insertAvatarObject(input: { objectKey: string; createdByUserId: string; cleanupAfter: Date }) {
  const [row] = await db.insert(storageObjects).values({ objectKey: input.objectKey, state: "pending", createdByUserId: input.createdByUserId, cleanupAfter: input.cleanupAfter }).returning({ id: storageObjects.id })
  return row ?? null
}

export async function insertAvatarUpload(input: {
  objectId: string; stagedKey: string; userId: string; organizationId: string | null
  expectedContentType: string; expectedByteSize: number; expiresAt: Date; cleanupAfter: Date
}) {
  const [row] = await db.insert(storageUploads).values(input).returning({ id: storageUploads.id })
  return row ?? null
}

export async function deleteAvatarStorageObject(objectId: string): Promise<void> {
  await db.delete(storageObjects).where(eq(storageObjects.id, objectId))
}

export async function findAvatarStorageObject(objectId: string) {
  const [row] = await db.select({ id: storageObjects.id, objectKey: storageObjects.objectKey }).from(storageObjects).where(eq(storageObjects.id, objectId)).limit(1)
  return row ?? null
}

export async function deleteAvatarObjectRow(objectId: string): Promise<void> {
  await db.delete(storageObjects).where(eq(storageObjects.id, objectId))
}

export async function findAvatarUpload(input: { uploadId: string; userId: string; organizationId: string | null; pendingOnly: boolean }): Promise<AvatarUploadRow | null> {
  const [row] = await db.select().from(storageUploads).where(and(
    eq(storageUploads.id, input.uploadId),
    eq(storageUploads.userId, input.userId),
    input.organizationId === null ? isNull(storageUploads.organizationId) : eq(storageUploads.organizationId, input.organizationId),
    input.pendingOnly ? eq(storageUploads.state, "pending") : undefined
  )).limit(1)
  return row ?? null
}

export async function findAvatarObjectKey(objectId: string) {
  const [row] = await db.select({ objectKey: storageObjects.objectKey }).from(storageObjects).where(eq(storageObjects.id, objectId)).limit(1)
  return row ?? null
}
