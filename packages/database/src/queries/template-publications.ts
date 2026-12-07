import { and, asc, eq } from "drizzle-orm"
import { db } from "../client.js"
import { templatePublications, templates, user } from "../schema/index.js"
import { storageObjects } from "../schema/avatars.js"

export async function listPendingTemplatePublicationRows() {
  return db
    .select({
      id: templatePublications.id,
      templateId: templatePublications.templateId,
      organizationName: templatePublications.organizationName,
      organizationSlug: templatePublications.organizationSlug,
      slug: templatePublications.slug,
      name: templatePublications.name,
      description: templatePublications.description,
      owner: templatePublications.owner,
      repo: templatePublications.repo,
      category: templatePublications.category,
      labels: templatePublications.labels,
      license: templatePublications.license,
      canonicalUrl: templatePublications.canonicalUrl,
      sourceCommit: templatePublications.sourceCommit,
      submittedAt: templatePublications.submittedAt,
      distributionRightsConfirmed:
        templatePublications.distributionRightsConfirmed,
      stars: templatePublications.stars,
      repositoryName: templatePublications.repositoryName,
      imageObjectId: templatePublications.imageObjectId,
    })
    .from(templatePublications)
    .where(eq(templatePublications.reviewStatus, "pending"))
    .orderBy(asc(templatePublications.submittedAt))
}

async function findActiveImageReferences(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  objectId: string
) {
  const [working] = await tx
    .select({ id: templates.id })
    .from(templates)
    .where(eq(templates.imageObjectId, objectId))
    .limit(1)
  const publications = await tx
    .select({
      publicationState: templatePublications.publicationState,
      reviewStatus: templatePublications.reviewStatus,
    })
    .from(templatePublications)
    .where(eq(templatePublications.imageObjectId, objectId))
  return {
    working: Boolean(working),
    current: publications.some((row) => row.publicationState === "current"),
    pending: publications.some((row) => row.reviewStatus === "pending"),
  }
}

export async function approveTemplatePublicationRow(input: {
  publicationId: string
  adminUserId: string
  reviewedAt: Date
  reviewReason: string | null
}): Promise<
  | { kind: "forbidden" }
  | { kind: "not-pending" }
  | { kind: "approved"; id: string; publicationState: "current" }
> {
  return db.transaction(async (tx) => {
    const [actor] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, input.adminUserId), eq(user.role, "admin")))
      .limit(1)
    if (!actor) return { kind: "forbidden" }
    const [pending] = await tx
      .select({ templateId: templatePublications.templateId })
      .from(templatePublications)
      .where(
        and(
          eq(templatePublications.id, input.publicationId),
          eq(templatePublications.reviewStatus, "pending")
        )
      )
      .limit(1)
    if (!pending) return { kind: "not-pending" }
    await tx
      .select({ id: templates.id })
      .from(templates)
      .where(eq(templates.id, pending.templateId))
      .for("update")
      .limit(1)
    const superseded = await tx
      .select({ imageObjectId: templatePublications.imageObjectId })
      .from(templatePublications)
      .where(
        and(
          eq(templatePublications.templateId, pending.templateId),
          eq(templatePublications.publicationState, "current")
        )
      )
    await tx
      .update(templatePublications)
      .set({ publicationState: "superseded", imageObjectId: null })
      .where(
        and(
          eq(templatePublications.templateId, pending.templateId),
          eq(templatePublications.publicationState, "current")
        )
      )
    const candidates = new Set(
      superseded
        .map((row) => row.imageObjectId)
        .filter((id): id is string => id !== null)
    )
    for (const objectId of candidates) {
      const refs = await findActiveImageReferences(tx, objectId)
      if (!refs.working && !refs.current && !refs.pending) {
        await tx
          .update(storageObjects)
          .set({ state: "delete_pending", cleanupAfter: new Date() })
          .where(eq(storageObjects.id, objectId))
      }
    }
    const [approved] = await tx
      .update(templatePublications)
      .set({
        reviewStatus: "approved",
        publicationState: "current",
        reviewedBy: input.adminUserId,
        reviewedAt: input.reviewedAt,
        reviewReason: input.reviewReason,
      })
      .where(
        and(
          eq(templatePublications.id, input.publicationId),
          eq(templatePublications.reviewStatus, "pending")
        )
      )
      .returning({
        id: templatePublications.id,
        publicationState: templatePublications.publicationState,
      })
    if (!approved) return { kind: "not-pending" }
    return { kind: "approved", id: approved.id, publicationState: "current" }
  })
}

export async function rejectTemplatePublicationRow(input: {
  publicationId: string
  adminUserId: string
  reviewedAt: Date
  reviewReason: string
}): Promise<
  | { kind: "forbidden" }
  | { kind: "not-pending" }
  | { kind: "rejected"; id: string }
> {
  return db.transaction(async (tx) => {
    const [actor] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, input.adminUserId), eq(user.role, "admin")))
      .limit(1)
    if (!actor) return { kind: "forbidden" }
    const [target] = await tx
      .select({ templateId: templatePublications.templateId })
      .from(templatePublications)
      .where(eq(templatePublications.id, input.publicationId))
      .limit(1)
    if (!target) return { kind: "not-pending" }
    await tx
      .select({ id: templates.id })
      .from(templates)
      .where(eq(templates.id, target.templateId))
      .for("update")
      .limit(1)
    const [existing] = await tx
      .select({
        id: templatePublications.id,
        imageObjectId: templatePublications.imageObjectId,
      })
      .from(templatePublications)
      .where(
        and(
          eq(templatePublications.id, input.publicationId),
          eq(templatePublications.reviewStatus, "pending")
        )
      )
      .for("update")
      .limit(1)
    if (!existing) return { kind: "not-pending" }
    await tx
      .update(templatePublications)
      .set({
        reviewStatus: "rejected",
        imageObjectId: null,
        reviewedBy: input.adminUserId,
        reviewedAt: input.reviewedAt,
        reviewReason: input.reviewReason,
      })
      .where(eq(templatePublications.id, input.publicationId))
    if (existing.imageObjectId) {
      const refs = await findActiveImageReferences(tx, existing.imageObjectId)
      if (!refs.working && !refs.current && !refs.pending) {
        await tx
          .update(storageObjects)
          .set({ state: "delete_pending", cleanupAfter: new Date() })
          .where(eq(storageObjects.id, existing.imageObjectId))
      }
    }
    return { kind: "rejected", id: existing.id }
  })
}
