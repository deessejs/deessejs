import { and, eq, isNull, lte } from "drizzle-orm"

import { db } from "../../client.js"

import { member, storageObjects, templateImageUploads, templatePublications, templates, user } from "../../schema/index.js"

export async function findTemplateImageTarget(templateId: string) {
  const [row] = await db.select({ id: templates.id, ownerType: templates.ownerType, organizationId: templates.organizationId, imageObjectId: templates.imageObjectId }).from(templates).where(and(eq(templates.id, templateId), isNull(templates.archivedAt))).limit(1)
  return row ?? null
}

export async function findTemplateImagePlatformRole(userId: string) {
  const [row] = await db.select({ role: user.role }).from(user).where(eq(user.id, userId)).limit(1)
  return row ?? null
}

export async function findTemplateImageMemberRole(input: { organizationId: string; userId: string }) {
  const [row] = await db.select({ role: member.role }).from(member).where(and(eq(member.organizationId, input.organizationId), eq(member.userId, input.userId))).limit(1)
  return row ?? null
}

export async function createTemplateImageObject(input: { objectKey: string; createdByUserId: string }) {
  const [row] = await db.insert(storageObjects).values({ objectKey: input.objectKey, state: "pending", createdByUserId: input.createdByUserId }).returning({ id: storageObjects.id })
  return row ?? null
}

export async function createTemplateImageUpload(input: {
  templateId: string; objectId: string; stagedKey: string; userId: string; organizationId: string | null
  expectedContentType: string; expectedByteSize: number; expiresAt: Date
}) {
  const [row] = await db.insert(templateImageUploads).values(input).returning({ id: templateImageUploads.id })
  return row ?? null
}

export async function findTemplateImageUpload(input: { uploadId: string; templateId: string; userId: string }) {
  const [row] = await db.select({
    id: templateImageUploads.id, objectId: templateImageUploads.objectId, stagedKey: templateImageUploads.stagedKey,
    expectedContentType: templateImageUploads.expectedContentType, expectedByteSize: templateImageUploads.expectedByteSize,
    expiresAt: templateImageUploads.expiresAt,
  }).from(templateImageUploads).where(and(
    eq(templateImageUploads.id, input.uploadId),
    eq(templateImageUploads.templateId, input.templateId),
    eq(templateImageUploads.userId, input.userId)
  )).limit(1)
  return row ?? null
}

export async function findTemplateImageObjectKey(objectId: string) {
  const [row] = await db.select({ key: storageObjects.objectKey }).from(storageObjects).where(eq(storageObjects.id, objectId)).limit(1)
  return row ?? null
}

async function findActiveImageReferences(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], objectId: string) {
  const [working] = await tx.select({ id: templates.id }).from(templates).where(eq(templates.imageObjectId, objectId)).limit(1)
  const publications = await tx.select({ publicationState: templatePublications.publicationState, reviewStatus: templatePublications.reviewStatus }).from(templatePublications).where(eq(templatePublications.imageObjectId, objectId))
  return Boolean(working) || publications.some((row) => row.publicationState === "current" || row.reviewStatus === "pending")
}

async function markImageObjectForCleanup(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], objectId: string, now: Date) {
  await tx.update(storageObjects).set({ state: "delete_pending", cleanupAfter: now }).where(eq(storageObjects.id, objectId))
}

export async function completeTemplateImageUpload(input: { templateId: string; uploadId: string; objectId: string; byteSize: number; verifiedAt: Date }): Promise<void> {
  await db.transaction(async (tx) => {
    const [template] = await tx.select({ imageObjectId: templates.imageObjectId }).from(templates).where(and(eq(templates.id, input.templateId), isNull(templates.archivedAt))).for("update").limit(1)
    if (!template) throw new Error("TEMPLATE_IMAGE_NOT_FOUND")
    const previousId = template.imageObjectId
    await tx.update(storageObjects).set({ state: "ready", contentType: "image/webp", byteSize: input.byteSize, verifiedAt: input.verifiedAt }).where(eq(storageObjects.id, input.objectId))
    await tx.update(templates).set({ imageObjectId: input.objectId }).where(eq(templates.id, input.templateId))
    await tx.delete(templateImageUploads).where(eq(templateImageUploads.id, input.uploadId))
    if (previousId && previousId !== input.objectId && !(await findActiveImageReferences(tx, previousId))) {
      await markImageObjectForCleanup(tx, previousId, new Date())
    }
  })
}

export async function detachSupersededTemplatePublicationImages(templateId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const superseded = await tx.select({ imageObjectId: templatePublications.imageObjectId }).from(templatePublications).where(and(
      eq(templatePublications.templateId, templateId), eq(templatePublications.publicationState, "current")
    ))
    await tx.update(templatePublications).set({ publicationState: "superseded", imageObjectId: null }).where(and(
      eq(templatePublications.templateId, templateId), eq(templatePublications.publicationState, "current")
    ))
    const candidates = new Set(superseded.map((row) => row.imageObjectId).filter((id): id is string => id !== null))
    for (const objectId of candidates) {
      if (!(await findActiveImageReferences(tx, objectId))) await markImageObjectForCleanup(tx, objectId, new Date())
    }
  })
}

export async function transitionPendingTemplatePublicationImage(input: {
  publicationId: string
  reviewStatus: "rejected" | "withdrawn"
  metadata?: { reviewedBy?: string; reviewedAt?: Date; reviewReason?: string }
}): Promise<{ id: string } | null> {
  return db.transaction(async (tx) => {
    const [target] = await tx.select({ templateId: templatePublications.templateId }).from(templatePublications).where(eq(templatePublications.id, input.publicationId)).limit(1)
    if (!target) return null
    await tx.select({ id: templates.id }).from(templates).where(eq(templates.id, target.templateId)).for("update").limit(1)
    const [existing] = await tx.select({ id: templatePublications.id, imageObjectId: templatePublications.imageObjectId }).from(templatePublications).where(and(
      eq(templatePublications.id, input.publicationId), eq(templatePublications.reviewStatus, "pending")
    )).for("update").limit(1)
    if (!existing) return null
    await tx.update(templatePublications).set({ reviewStatus: input.reviewStatus, imageObjectId: null, ...input.metadata }).where(eq(templatePublications.id, input.publicationId))
    if (existing.imageObjectId && !(await findActiveImageReferences(tx, existing.imageObjectId))) {
      await markImageObjectForCleanup(tx, existing.imageObjectId, new Date())
    }
    return { id: existing.id }
  })
}

export async function listExpiredTemplateImageUploads(now: Date, limit: number) {
  return db.select().from(templateImageUploads).where(lte(templateImageUploads.expiresAt, now)).limit(limit)
}

export async function deleteTemplateImageUpload(uploadId: string): Promise<void> {
  await db.delete(templateImageUploads).where(eq(templateImageUploads.id, uploadId))
}

export async function deleteTemplateImageStorageObject(objectId: string): Promise<void> {
  await db.delete(storageObjects).where(eq(storageObjects.id, objectId))
}
