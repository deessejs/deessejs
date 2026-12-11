import {
  and,
  asc,
  desc,
  eq,
  isNotNull,
  isNull,
  lte,
  max,
  or,
  sql,
} from "drizzle-orm"
import { db } from "../../client.js"
import {
  designSystemDrafts,
  designSystemItems,
  designSystemPublicationEvents,
  designSystemReviews,
  designSystemVersions,
} from "../../schema/design-system.js"
import { user } from "../../schema/auth.js"
import { designSystemImageUploads } from "../../schema/design-system.js"
import { storageObjects } from "../../schema/avatars.js"

export type GlobalAdminPredicate = { actorId: string; requiredRole: "admin" }

export async function isGlobalAdmin(actorId: string): Promise<boolean> {
  const [actor] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, actorId), eq(user.role, "admin")))
    .limit(1)
  return actor !== undefined
}

export async function listPublishedDesignSystemItems() {
  return db
    .select({ registryItem: designSystemVersions.registryItem })
    .from(designSystemItems)
    .innerJoin(
      designSystemVersions,
      and(
        eq(designSystemVersions.itemId, designSystemItems.id),
        sql`${designSystemVersions.version} = ${designSystemItems.currentVersion}`
      )
    )
    .where(isNotNull(designSystemItems.currentVersion))
    .orderBy(asc(designSystemItems.kind), asc(designSystemItems.slug))
}

export async function listPublishedDesignSystemEntries() {
  return db
    .select({
      kind: designSystemItems.kind,
      slug: designSystemItems.slug,
      version: designSystemItems.currentVersion,
      metadata: designSystemVersions.metadata,
      registryItem: designSystemVersions.registryItem,
      contentDigest: designSystemVersions.contentDigest,
      previewImageObjectId: designSystemVersions.previewImageObjectId,
    })
    .from(designSystemItems)
    .innerJoin(
      designSystemVersions,
      and(
        eq(designSystemVersions.itemId, designSystemItems.id),
        sql`${designSystemVersions.version} = ${designSystemItems.currentVersion}`
      )
    )
    .where(isNotNull(designSystemItems.currentVersion))
    .orderBy(asc(designSystemVersions.metadata), asc(designSystemItems.slug))
}

export async function getPublishedDesignSystemItem(input: {
  kind: "component" | "section"
  slug: string
  version?: number
}) {
  const filters =
    input.version === undefined
      ? and(
          eq(designSystemItems.kind, input.kind),
          eq(designSystemItems.slug, input.slug),
          isNotNull(designSystemItems.currentVersion),
          sql`${designSystemVersions.version} = ${designSystemItems.currentVersion}`
        )
      : and(
          eq(designSystemItems.kind, input.kind),
          eq(designSystemItems.slug, input.slug),
          eq(designSystemVersions.version, input.version)
        )
  const [row] = await db
    .select({ registryItem: designSystemVersions.registryItem })
    .from(designSystemItems)
    .innerJoin(
      designSystemVersions,
      eq(designSystemVersions.itemId, designSystemItems.id)
    )
    .where(filters)
    .limit(1)
  return row ?? null
}

export async function listDesignSystemItems() {
  return db
    .select({ item: designSystemItems, draft: designSystemDrafts, current: designSystemVersions })
    .from(designSystemItems)
    .leftJoin(
      designSystemDrafts,
      eq(designSystemDrafts.itemId, designSystemItems.id)
    )
    .leftJoin(
      designSystemVersions,
      and(
        eq(designSystemVersions.itemId, designSystemItems.id),
        eq(designSystemVersions.version, designSystemItems.currentVersion)
      )
    )
    .orderBy(asc(designSystemItems.kind), asc(designSystemItems.slug))
}

export async function getDesignSystemItem(itemId: string) {
  const [row] = await db
    .select({ item: designSystemItems, draft: designSystemDrafts })
    .from(designSystemItems)
    .leftJoin(
      designSystemDrafts,
      eq(designSystemDrafts.itemId, designSystemItems.id)
    )
    .where(eq(designSystemItems.id, itemId))
    .limit(1)
  if (!row) return null
  const versions = await db
    .select()
    .from(designSystemVersions)
    .where(eq(designSystemVersions.itemId, row.item.id))
    .orderBy(desc(designSystemVersions.version))
  const events = await db
    .select()
    .from(designSystemPublicationEvents)
    .where(eq(designSystemPublicationEvents.itemId, row.item.id))
    .orderBy(desc(designSystemPublicationEvents.occurredAt))
  const reviews = await db
    .select()
    .from(designSystemReviews)
    .where(eq(designSystemReviews.itemId, row.item.id))
    .orderBy(desc(designSystemReviews.id))
  return { ...row, versions, events, reviews }
}

export async function createDesignSystemReview(
  input: GlobalAdminPredicate & {
    itemId: string
    expectedRevision: number
    contentDigest: string
    decision: "approved" | "rejected"
    comment: string | null
  }
) {
  return db.transaction(async (tx) => {
    const [actor] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, input.actorId), eq(user.role, input.requiredRole)))
      .for("share")
      .limit(1)
    if (!actor) return { status: "forbidden" as const }
    const [draft] = await tx
      .select()
      .from(designSystemDrafts)
      .where(eq(designSystemDrafts.itemId, input.itemId))
      .for("update")
      .limit(1)
    if (!draft) return { status: "not-found" as const }
    if (
      draft.revision !== input.expectedRevision ||
      draft.contentDigest !== input.contentDigest
    ) {
      return { status: "stale" as const }
    }
    const [review] = await tx
      .insert(designSystemReviews)
      .values({
        itemId: input.itemId,
        revision: input.expectedRevision,
        contentDigest: input.contentDigest,
        decision: input.decision,
        comment: input.comment,
        reviewerId: input.actorId,
      })
      .returning({
        id: designSystemReviews.id,
        reviewedAt: designSystemReviews.reviewedAt,
      })
    if (!review) throw new Error("Design-system review insert returned no row.")
    return { status: "saved" as const, ...review }
  })
}

export async function createDesignSystemImageUpload(
  input: GlobalAdminPredicate & {
    itemId: string
    objectKey: string
    stagedKey: string
    expectedContentType: string
    expectedByteSize: number
    expiresAt: Date
  }
) {
  return db.transaction(async (tx) => {
    const [actor] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, input.actorId), eq(user.role, input.requiredRole)))
      .for("share")
      .limit(1)
    if (!actor) return { status: "forbidden" as const }
    const [item] = await tx
      .select({ id: designSystemItems.id })
      .from(designSystemItems)
      .where(eq(designSystemItems.id, input.itemId))
      .limit(1)
    if (!item) return { status: "not-found" as const }
    const [object] = await tx
      .insert(storageObjects)
      .values({
        objectKey: input.objectKey,
        state: "pending",
        createdByUserId: input.actorId,
      })
      .returning({ id: storageObjects.id })
    if (!object)
      throw new Error("Design-system image object insert returned no row.")
    const [upload] = await tx
      .insert(designSystemImageUploads)
      .values({
        itemId: input.itemId,
        objectId: object.id,
        stagedKey: input.stagedKey,
        createdBy: input.actorId,
        expectedContentType: input.expectedContentType,
        expectedByteSize: input.expectedByteSize,
        expiresAt: input.expiresAt,
      })
      .returning({ id: designSystemImageUploads.id })
    if (!upload)
      throw new Error("Design-system image upload insert returned no row.")
    return {
      status: "created" as const,
      uploadId: upload.id,
      objectId: object.id,
    }
  })
}

export async function beginDesignSystemImageUploadCompletion(input: {
  uploadId: string
  itemId: string
  actorId: string
  now: Date
  retryBefore: Date
}) {
  return db.transaction(async (tx) => {
    const [actor] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, input.actorId), eq(user.role, "admin")))
      .for("share")
      .limit(1)
    if (!actor) return { status: "forbidden" as const }
    const [upload] = await tx
      .select()
      .from(designSystemImageUploads)
      .where(
        and(
          eq(designSystemImageUploads.id, input.uploadId),
          eq(designSystemImageUploads.itemId, input.itemId),
          eq(designSystemImageUploads.createdBy, input.actorId)
        )
      )
      .for("update")
      .limit(1)
    if (
      !upload ||
      upload.completedAt ||
      upload.cleanupClaimedAt ||
      upload.expiresAt <= input.now
    )
      return { status: "not-found" as const }
    if (
      upload.completionClaimedAt &&
      upload.completionClaimedAt > input.retryBefore
    )
      return { status: "in-progress" as const }
    const [object] = await tx
      .select({ objectKey: storageObjects.objectKey })
      .from(storageObjects)
      .where(eq(storageObjects.id, upload.objectId))
      .limit(1)
    if (!object) return { status: "not-found" as const }
    await tx
      .update(designSystemImageUploads)
      .set({ completionClaimedAt: input.now })
      .where(eq(designSystemImageUploads.id, upload.id))
    return {
      status: "claimed" as const,
      upload: {
        id: upload.id,
        objectId: upload.objectId,
        objectKey: object.objectKey,
        stagedKey: upload.stagedKey,
        expectedContentType: upload.expectedContentType,
        expectedByteSize: upload.expectedByteSize,
        expiresAt: upload.expiresAt,
      },
      claimedAt: input.now,
    }
  })
}

export async function completeDesignSystemImageUpload(input: {
  uploadId: string
  itemId: string
  actorId: string
  objectId: string
  byteSize: number
  verifiedAt: Date
  claimedAt: Date
}) {
  return db.transaction(async (tx) => {
    const [actor] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, input.actorId), eq(user.role, "admin")))
      .for("share")
      .limit(1)
    if (!actor) return { status: "forbidden" as const }
    const [upload] = await tx
      .select()
      .from(designSystemImageUploads)
      .where(
        and(
          eq(designSystemImageUploads.id, input.uploadId),
          eq(designSystemImageUploads.itemId, input.itemId),
          eq(designSystemImageUploads.createdBy, input.actorId),
          eq(designSystemImageUploads.objectId, input.objectId)
        )
      )
      .for("update")
      .limit(1)
    if (!upload) return { status: "not-found" as const }
    if (upload.completedAt) return { status: "not-found" as const }
    if (upload.cleanupClaimedAt) return { status: "not-found" as const }
    if (!upload.completionClaimedAt) return { status: "not-found" as const }
    if (upload.completionClaimedAt.getTime() !== input.claimedAt.getTime())
      return { status: "not-found" as const }
    if (upload.expiresAt < input.verifiedAt)
      return { status: "not-found" as const }
    await tx
      .update(storageObjects)
      .set({
        state: "ready",
        contentType: "image/webp",
        byteSize: input.byteSize,
        verifiedAt: input.verifiedAt,
      })
      .where(eq(storageObjects.id, input.objectId))
    await tx
      .update(designSystemImageUploads)
      .set({ completedAt: input.verifiedAt })
      .where(eq(designSystemImageUploads.id, input.uploadId))
    return { status: "completed" as const }
  })
}

export async function markCompletedDesignSystemImageStageDeleted(input: {
  uploadId: string
  claimedAt: Date
  deletedAt: Date
}) {
  const [updated] = await db
    .update(designSystemImageUploads)
    .set({ stagedDeletedAt: input.deletedAt, completionClaimedAt: null })
    .where(
      and(
        eq(designSystemImageUploads.id, input.uploadId),
        isNotNull(designSystemImageUploads.completedAt),
        isNull(designSystemImageUploads.stagedDeletedAt),
        eq(designSystemImageUploads.completionClaimedAt, input.claimedAt)
      )
    )
    .returning({ id: designSystemImageUploads.id })
  return updated !== undefined
}

export async function releaseDesignSystemImageUploadCompletion(input: {
  uploadId: string
  claimedAt: Date
}) {
  await db
    .update(designSystemImageUploads)
    .set({ completionClaimedAt: null })
    .where(
      and(
        eq(designSystemImageUploads.id, input.uploadId),
        eq(designSystemImageUploads.completionClaimedAt, input.claimedAt)
      )
    )
}

export async function getDesignSystemImageObject(input: {
  itemId: string
  objectId: string
}) {
  const [row] = await db
    .select({
      key: storageObjects.objectKey,
      completedAt: designSystemImageUploads.completedAt,
      state: storageObjects.state,
    })
    .from(designSystemImageUploads)
    .innerJoin(
      storageObjects,
      eq(storageObjects.id, designSystemImageUploads.objectId)
    )
    .where(
      and(
        eq(designSystemImageUploads.itemId, input.itemId),
        eq(designSystemImageUploads.objectId, input.objectId)
      )
    )
    .limit(1)
  return row?.completedAt && row.state === "ready" ? { key: row.key } : null
}

export async function getPublishedDesignSystemImage(input: {
  kind: "component" | "section"
  slug: string
  version: number
}) {
  const [row] = await db
    .select({ key: storageObjects.objectKey })
    .from(designSystemItems)
    .innerJoin(
      designSystemVersions,
      eq(designSystemVersions.itemId, designSystemItems.id)
    )
    .innerJoin(
      storageObjects,
      eq(storageObjects.id, designSystemVersions.previewImageObjectId)
    )
    .where(
      and(
        eq(designSystemItems.kind, input.kind),
        eq(designSystemItems.slug, input.slug),
        eq(designSystemVersions.version, input.version),
        eq(storageObjects.state, "ready")
      )
    )
    .limit(1)
  return row ?? null
}

/** Expired, incomplete uploads cannot be referenced by drafts or versions. */
export async function claimExpiredDesignSystemImageUploads(input: {
  now: Date
  retryBefore: Date
  limit: number
}) {
  return db.transaction(async (tx) => {
    const uploads = await tx
      .select({
        id: designSystemImageUploads.id,
        objectId: designSystemImageUploads.objectId,
        objectKey: storageObjects.objectKey,
        stagedKey: designSystemImageUploads.stagedKey,
        completedAt: designSystemImageUploads.completedAt,
      })
      .from(designSystemImageUploads)
      .innerJoin(
        storageObjects,
        eq(storageObjects.id, designSystemImageUploads.objectId)
      )
      .where(
        and(
          or(
            and(
              isNull(designSystemImageUploads.completedAt),
              lte(designSystemImageUploads.expiresAt, input.now),
              or(
                isNull(designSystemImageUploads.completionClaimedAt),
                lte(
                  designSystemImageUploads.completionClaimedAt,
                  input.retryBefore
                )
              )
            ),
            and(
              isNotNull(designSystemImageUploads.completedAt),
              isNull(designSystemImageUploads.stagedDeletedAt),
              lte(designSystemImageUploads.completedAt, input.retryBefore),
              or(
                isNull(designSystemImageUploads.completionClaimedAt),
                lte(
                  designSystemImageUploads.completionClaimedAt,
                  input.retryBefore
                )
              )
            )
          ),
          or(
            isNull(designSystemImageUploads.cleanupClaimedAt),
            lte(designSystemImageUploads.cleanupClaimedAt, input.retryBefore)
          )
        )
      )
      .orderBy(
        asc(designSystemImageUploads.expiresAt),
        asc(designSystemImageUploads.id)
      )
      .limit(input.limit)
      .for("update")

    for (const upload of uploads) {
      await tx
        .update(designSystemImageUploads)
        .set({ cleanupClaimedAt: input.now, completionClaimedAt: null })
        .where(eq(designSystemImageUploads.id, upload.id))
    }
    return uploads.map((upload) => ({
      ...upload,
      cleanupType: upload.completedAt
        ? ("staged" as const)
        : ("expired" as const),
      claimedAt: input.now,
    }))
  })
}

export async function markDesignSystemImageStageDeletedByCleanup(input: {
  id: string
  claimedAt: Date
  deletedAt: Date
}) {
  const [updated] = await db
    .update(designSystemImageUploads)
    .set({ stagedDeletedAt: input.deletedAt, cleanupClaimedAt: null })
    .where(
      and(
        eq(designSystemImageUploads.id, input.id),
        isNotNull(designSystemImageUploads.completedAt),
        isNull(designSystemImageUploads.stagedDeletedAt),
        eq(designSystemImageUploads.cleanupClaimedAt, input.claimedAt)
      )
    )
    .returning({ id: designSystemImageUploads.id })
  return updated !== undefined
}

export async function deleteExpiredDesignSystemImageUpload(input: {
  id: string
  now: Date
  claimedAt: Date
}) {
  const [deleted] = await db
    .delete(designSystemImageUploads)
    .where(
      and(
        eq(designSystemImageUploads.id, input.id),
        isNull(designSystemImageUploads.completedAt),
        lte(designSystemImageUploads.expiresAt, input.now),
        eq(designSystemImageUploads.cleanupClaimedAt, input.claimedAt)
      )
    )
    .returning({ id: designSystemImageUploads.id })
  return deleted !== undefined
}

export async function getDesignSystemItemIdentity(itemId: string) {
  const [item] = await db
    .select({
      id: designSystemItems.id,
      kind: designSystemItems.kind,
      slug: designSystemItems.slug,
    })
    .from(designSystemItems)
    .where(eq(designSystemItems.id, itemId))
    .limit(1)
  return item ?? null
}

export async function createDesignSystemDraft(
  input: GlobalAdminPredicate & {
    kind: "component" | "section"
    slug: string
    metadata: string
    registryItem: string
    contentDigest: string
    previewImageObjectId: string | null
  }
) {
  try {
    return await db.transaction(async (tx) => {
      const [actor] = await tx
        .select({ id: user.id })
        .from(user)
        .where(
          and(eq(user.id, input.actorId), eq(user.role, input.requiredRole))
        )
        .for("share")
        .limit(1)
      if (!actor) return { status: "forbidden" as const }
      const [item] = await tx
        .insert(designSystemItems)
        .values({
          kind: input.kind,
          slug: input.slug,
          createdBy: input.actorId,
        })
        .returning()
      if (!item) throw new Error("Design-system item insert returned no row.")
      await tx.insert(designSystemDrafts).values({
        itemId: item.id,
        revision: 1,
        metadata: input.metadata,
        registryItem: input.registryItem,
        contentDigest: input.contentDigest,
        previewImageObjectId: input.previewImageObjectId,
        updatedBy: input.actorId,
      })
      return { status: "created" as const, item }
    })
  } catch (error) {
    if (isUniqueViolation(error)) return { status: "duplicate" as const }
    throw error
  }
}

export async function saveDesignSystemDraft(
  input: GlobalAdminPredicate & {
    itemId: string
    expectedRevision: number
    metadata: string
    registryItem: string
    contentDigest: string
    previewImageObjectId: string | null
  }
) {
  return db.transaction(async (tx) => {
    const [actor] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, input.actorId), eq(user.role, input.requiredRole)))
      .for("share")
      .limit(1)
    if (!actor) return { status: "forbidden" as const }
    const [saved] = await tx
      .update(designSystemDrafts)
      .set({
        revision: input.expectedRevision + 1,
        metadata: input.metadata,
        registryItem: input.registryItem,
        contentDigest: input.contentDigest,
        previewImageObjectId: input.previewImageObjectId,
        updatedBy: input.actorId,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(designSystemDrafts.itemId, input.itemId),
          eq(designSystemDrafts.revision, input.expectedRevision)
        )
      )
      .returning({ revision: designSystemDrafts.revision })
    return saved
      ? { status: "saved" as const, revision: saved.revision }
      : { status: "stale" as const }
  })
}

export async function publishDesignSystemDraft(
  input: GlobalAdminPredicate & {
    itemId: string
    expectedRevision: number
    expectedCurrentVersion: number | null
    contentDigest: string
  }
) {
  return db.transaction(async (tx) => {
    const [actor] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, input.actorId), eq(user.role, input.requiredRole)))
      .for("share")
      .limit(1)
    if (!actor) return { status: "forbidden" as const }
    const [item] = await tx
      .select()
      .from(designSystemItems)
      .where(eq(designSystemItems.id, input.itemId))
      .for("update")
      .limit(1)
    if (!item) return { status: "not-found" as const }
    if (item.currentVersion !== input.expectedCurrentVersion)
      return { status: "stale-publication" as const }
    const [draft] = await tx
      .select()
      .from(designSystemDrafts)
      .where(eq(designSystemDrafts.itemId, item.id))
      .for("update")
      .limit(1)
    if (
      !draft ||
      draft.revision !== input.expectedRevision ||
      draft.contentDigest !== input.contentDigest
    ) {
      return { status: "stale-draft" as const }
    }
    const [review] = await tx
      .select()
      .from(designSystemReviews)
      .where(
        and(
          eq(designSystemReviews.itemId, item.id),
          eq(designSystemReviews.revision, input.expectedRevision),
          eq(designSystemReviews.contentDigest, input.contentDigest)
        )
      )
      .orderBy(desc(designSystemReviews.id))
      .limit(1)
    if (review?.decision !== "approved")
      return { status: "not-reviewed" as const }
    const [maximum] = await tx
      .select({ version: max(designSystemVersions.version) })
      .from(designSystemVersions)
      .where(eq(designSystemVersions.itemId, item.id))
    const version = (maximum?.version ?? 0) + 1
    const publishedAt = new Date()
    await tx.insert(designSystemVersions).values({
      itemId: item.id,
      version,
      metadata: draft.metadata,
      registryItem: draft.registryItem,
      contentDigest: draft.contentDigest,
      previewImageObjectId: draft.previewImageObjectId,
      publishedBy: input.actorId,
      publishedAt,
    })
    await tx
      .update(designSystemItems)
      .set({ currentVersion: version, updatedAt: publishedAt })
      .where(eq(designSystemItems.id, item.id))
    await tx.insert(designSystemPublicationEvents).values({
      itemId: item.id,
      eventType: "publish",
      fromVersion: item.currentVersion,
      toVersion: version,
      actorId: input.actorId,
    })
    return {
      status: "published" as const,
      itemId: item.id,
      version,
      contentDigest: draft.contentDigest,
      publishedAt,
    }
  })
}

export async function rollbackDesignSystemPublication(
  input: GlobalAdminPredicate & {
    itemId: string
    expectedCurrentVersion: number
    targetVersion: number
    reason: string
  }
) {
  return db.transaction(async (tx) => {
    const [actor] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, input.actorId), eq(user.role, input.requiredRole)))
      .for("share")
      .limit(1)
    if (!actor) return { status: "forbidden" as const }
    const [item] = await tx
      .select()
      .from(designSystemItems)
      .where(eq(designSystemItems.id, input.itemId))
      .for("update")
      .limit(1)
    if (!item) return { status: "not-found" as const }
    if (item.currentVersion !== input.expectedCurrentVersion)
      return { status: "stale-publication" as const }
    const [target] = await tx
      .select({ version: designSystemVersions.version })
      .from(designSystemVersions)
      .where(
        and(
          eq(designSystemVersions.itemId, item.id),
          eq(designSystemVersions.version, input.targetVersion)
        )
      )
      .limit(1)
    if (!target) return { status: "version-not-found" as const }
    const updatedAt = new Date()
    await tx
      .update(designSystemItems)
      .set({ currentVersion: target.version, updatedAt })
      .where(eq(designSystemItems.id, item.id))
    await tx.insert(designSystemPublicationEvents).values({
      itemId: item.id,
      eventType: "rollback",
      fromVersion: item.currentVersion,
      toVersion: target.version,
      reason: input.reason,
      actorId: input.actorId,
    })
    return {
      status: "rolled-back" as const,
      itemId: item.id,
      currentVersion: target.version,
    }
  })
}

export async function unpublishDesignSystemItem(
  input: GlobalAdminPredicate & {
    itemId: string
    expectedCurrentVersion: number
    reason: string
  }
) {
  return db.transaction(async (tx) => {
    const [actor] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, input.actorId), eq(user.role, input.requiredRole)))
      .for("share")
      .limit(1)
    if (!actor) return { status: "forbidden" as const }
    const [item] = await tx
      .select()
      .from(designSystemItems)
      .where(eq(designSystemItems.id, input.itemId))
      .for("update")
      .limit(1)
    if (!item) return { status: "not-found" as const }
    if (item.currentVersion !== input.expectedCurrentVersion)
      return { status: "stale-publication" as const }
    const updatedAt = new Date()
    await tx
      .update(designSystemItems)
      .set({ currentVersion: null, updatedAt })
      .where(eq(designSystemItems.id, item.id))
    await tx.insert(designSystemPublicationEvents).values({
      itemId: item.id,
      eventType: "unpublish",
      fromVersion: item.currentVersion,
      toVersion: null,
      reason: input.reason,
      actorId: input.actorId,
    })
    return { status: "unpublished" as const, itemId: item.id }
  })
}

function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error
  for (let depth = 0; depth < 5; depth += 1) {
    if (typeof current !== "object" || current === null) return false
    if ("code" in current && current.code === "23505") return true
    current = "cause" in current ? current.cause : null
  }
  return false
}
