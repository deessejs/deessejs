import { and, asc, eq, isNull, lte } from "drizzle-orm"
import { db } from "../client.js"
import { member, organizationAvatars, storageObjects, storageUploads, userAvatars } from "../schema/index.js"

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

export async function markAvatarUploadForCleanup(input: { uploadId: string; objectId: string; cleanupAfter: Date }): Promise<void> {
  await db.update(storageUploads).set({ state: "delete_pending", cleanupAfter: input.cleanupAfter }).where(eq(storageUploads.id, input.uploadId))
  await db.update(storageObjects).set({ state: "delete_pending", cleanupAfter: input.cleanupAfter }).where(eq(storageObjects.id, input.objectId))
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

async function markAvatarObjectForCleanup(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], objectId: string) {
  const [upload] = await tx.select({ cleanupAfter: storageUploads.cleanupAfter }).from(storageUploads).where(eq(storageUploads.objectId, objectId)).limit(1)
  await tx.update(storageObjects).set({ state: "delete_pending", cleanupAfter: upload?.cleanupAfter ?? new Date() }).where(eq(storageObjects.id, objectId))
}

export interface AvatarPromotionTransaction {
  lockPendingUpload(uploadId: string): Promise<boolean>
  lockOrganizationRole(userId: string, organizationId: string): Promise<string | null>
  promote(input: {
    target: { kind: "user"; userId: string } | { kind: "organization"; organizationId: string }
    uploadId: string
    objectId: string
    byteSize: number
    verifiedAt: Date
  }): Promise<void>
}

export async function withAvatarPromotionTransaction<T>(work: (transaction: AvatarPromotionTransaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => work({
    async lockPendingUpload(uploadId) {
      const [locked] = await tx.select({ state: storageUploads.state }).from(storageUploads).where(eq(storageUploads.id, uploadId)).for("update").limit(1)
      return locked?.state === "pending"
    },
    async lockOrganizationRole(userId, organizationId) {
      const [membership] = await tx.select({ role: member.role }).from(member).where(and(eq(member.organizationId, organizationId), eq(member.userId, userId))).for("update").limit(1)
      return membership?.role ?? null
    },
    async promote(input) {
      const ownerId = input.target.kind === "user" ? input.target.userId : input.target.organizationId
      const [previous] = input.target.kind === "user"
        ? await tx.select({ objectId: userAvatars.objectId }).from(userAvatars).where(eq(userAvatars.userId, ownerId)).limit(1)
        : await tx.select({ objectId: organizationAvatars.objectId }).from(organizationAvatars).where(eq(organizationAvatars.organizationId, ownerId)).limit(1)
      await tx.update(storageObjects).set({ state: "ready", contentType: "image/webp", byteSize: input.byteSize, verifiedAt: input.verifiedAt, cleanupAfter: null }).where(eq(storageObjects.id, input.objectId))
      if (input.target.kind === "user") {
        await tx.insert(userAvatars).values({ userId: ownerId, objectId: input.objectId }).onConflictDoUpdate({ target: userAvatars.userId, set: { objectId: input.objectId, updatedAt: new Date() } })
      } else {
        await tx.insert(organizationAvatars).values({ organizationId: ownerId, objectId: input.objectId }).onConflictDoUpdate({ target: organizationAvatars.organizationId, set: { objectId: input.objectId, updatedAt: new Date() } })
      }
      await tx.update(storageUploads).set({ state: "promoted" }).where(eq(storageUploads.id, input.uploadId))
      const oldId = previous?.objectId
      if (oldId && oldId !== input.objectId) await markAvatarObjectForCleanup(tx, oldId)
    },
  }))
}

export async function findUserAvatar(userId: string) {
  const [row] = await db.select({ objectId: userAvatars.objectId }).from(userAvatars).innerJoin(storageObjects, eq(storageObjects.id, userAvatars.objectId)).where(and(
    eq(userAvatars.userId, userId), eq(storageObjects.state, "ready")
  )).limit(1)
  return row ?? null
}

export async function findOrganizationAvatar(organizationId: string) {
  const [row] = await db.select({ objectId: organizationAvatars.objectId }).from(organizationAvatars).innerJoin(storageObjects, eq(storageObjects.id, organizationAvatars.objectId)).where(and(
    eq(organizationAvatars.organizationId, organizationId), eq(storageObjects.state, "ready")
  )).limit(1)
  return row ?? null
}

export async function removeUserAvatarReference(userId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const [avatar] = await tx.select({ objectId: userAvatars.objectId }).from(userAvatars).where(eq(userAvatars.userId, userId)).limit(1)
    if (!avatar) return
    await tx.delete(userAvatars).where(eq(userAvatars.userId, userId))
    await markAvatarObjectForCleanup(tx, avatar.objectId)
  })
}

export async function removeOrganizationAvatarReference(organizationId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const [avatar] = await tx.select({ objectId: organizationAvatars.objectId }).from(organizationAvatars).where(eq(organizationAvatars.organizationId, organizationId)).limit(1)
    if (!avatar) return
    await tx.delete(organizationAvatars).where(eq(organizationAvatars.organizationId, organizationId))
    await markAvatarObjectForCleanup(tx, avatar.objectId)
  })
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
