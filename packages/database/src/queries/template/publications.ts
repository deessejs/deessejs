import { and, asc, eq } from "drizzle-orm"

import { db } from "../../client.js"

import { templatePublications, templates, user } from "../../schema/index.js"

import { storageObjects } from "../../schema/avatars.js"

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
      distributionRightsConfirmed: templatePublications.distributionRightsConfirmed,
      stars: templatePublications.stars,
      repositoryName: templatePublications.repositoryName,
      imageObjectId: templatePublications.imageObjectId,
    })
    .from(templatePublications)
    .where(eq(templatePublications.reviewStatus, "pending"))
    .orderBy(asc(templatePublications.submittedAt))
}

export interface TemplatePublicationImageReferenceState {
  hasWorkingReference: boolean
  hasCurrentPublication: boolean
  hasPendingPublication: boolean
}

export interface TemplatePublicationReviewTransaction {
  findUserRole(userId: string): Promise<string | null>
  findPendingPublicationTemplateId(publicationId: string): Promise<string | null>
  findPublicationTemplateId(publicationId: string): Promise<string | null>
  lockTemplateById(templateId: string): Promise<boolean>
  listCurrentPublicationImages(templateId: string): Promise<Array<{ imageObjectId: string | null }>>
  supersedeCurrentPublications(templateId: string, publicationState: "superseded"): Promise<void>
  lockPendingPublication(publicationId: string): Promise<{ id: string; imageObjectId: string | null } | null>
  getImageReferenceState(imageObjectId: string): Promise<TemplatePublicationImageReferenceState>
  markImageForCleanup(imageObjectId: string, state: "delete_pending", cleanupAfter: Date): Promise<void>
  approvePendingPublication(input: {
    publicationId: string
    adminUserId: string
    reviewedAt: Date
    reviewReason: string | null
    reviewStatus: "approved"
    publicationState: "current"
  }): Promise<{ kind: "not-pending" } | { kind: "approved"; id: string; publicationState: "current" }>
  rejectPendingPublication(input: {
    publicationId: string
    adminUserId: string
    reviewedAt: Date
    reviewReason: string
    reviewStatus: "rejected"
    imageObjectId: null
  }): Promise<{ id: string } | undefined>
}

export async function withTemplatePublicationReview<T>(
  work: (transaction: TemplatePublicationReviewTransaction) => Promise<T>
): Promise<T> {
  return db.transaction(async (tx) => work({
    async findUserRole(userId) {
      const [actor] = await tx
        .select({ role: user.role })
        .from(user)
        .where(eq(user.id, userId))
        .limit(1)
      return actor?.role ?? null
    },
    async findPendingPublicationTemplateId(publicationId) {
      const [pending] = await tx
        .select({ templateId: templatePublications.templateId })
        .from(templatePublications)
        .where(and(
          eq(templatePublications.id, publicationId),
          eq(templatePublications.reviewStatus, "pending")
        ))
        .limit(1)
      return pending?.templateId ?? null
    },
    async findPublicationTemplateId(publicationId) {
      const [target] = await tx
        .select({ templateId: templatePublications.templateId })
        .from(templatePublications)
        .where(eq(templatePublications.id, publicationId))
        .limit(1)
      return target?.templateId ?? null
    },
    async lockTemplateById(templateId) {
      const [template] = await tx
        .select({ archivedAt: templates.archivedAt })
        .from(templates)
        .where(eq(templates.id, templateId))
        .for("update")
        .limit(1)
      return template !== undefined && template.archivedAt === null
    },
    async listCurrentPublicationImages(templateId) {
      return tx
        .select({ imageObjectId: templatePublications.imageObjectId })
        .from(templatePublications)
        .where(and(
          eq(templatePublications.templateId, templateId),
          eq(templatePublications.publicationState, "current")
        ))
    },
    async supersedeCurrentPublications(templateId, publicationState) {
      await tx
        .update(templatePublications)
        .set({ publicationState, imageObjectId: null })
        .where(and(
          eq(templatePublications.templateId, templateId),
          eq(templatePublications.publicationState, "current")
        ))
    },
    async lockPendingPublication(publicationId) {
      const [publication] = await tx
        .select({ id: templatePublications.id, imageObjectId: templatePublications.imageObjectId })
        .from(templatePublications)
        .where(and(
          eq(templatePublications.id, publicationId),
          eq(templatePublications.reviewStatus, "pending")
        ))
        .for("update")
        .limit(1)
      return publication ?? null
    },
    async getImageReferenceState(imageObjectId) {
      const [working] = await tx
        .select({ id: templates.id })
        .from(templates)
        .where(eq(templates.imageObjectId, imageObjectId))
        .limit(1)
      const [current] = await tx
        .select({ id: templatePublications.id })
        .from(templatePublications)
        .where(and(
          eq(templatePublications.imageObjectId, imageObjectId),
          eq(templatePublications.publicationState, "current")
        ))
        .limit(1)
      const [pending] = await tx
        .select({ id: templatePublications.id })
        .from(templatePublications)
        .where(and(
          eq(templatePublications.imageObjectId, imageObjectId),
          eq(templatePublications.reviewStatus, "pending")
        ))
        .limit(1)
      return {
        hasWorkingReference: working !== undefined,
        hasCurrentPublication: current !== undefined,
        hasPendingPublication: pending !== undefined,
      }
    },
    async markImageForCleanup(imageObjectId, state, cleanupAfter) {
      await tx
        .update(storageObjects)
        .set({ state, cleanupAfter })
        .where(eq(storageObjects.id, imageObjectId))
    },
    async approvePendingPublication(input) {
      const [approved] = await tx
        .update(templatePublications)
        .set({
          reviewStatus: input.reviewStatus,
          publicationState: input.publicationState,
          reviewedBy: input.adminUserId,
          reviewedAt: input.reviewedAt,
          reviewReason: input.reviewReason,
        })
        .where(and(
          eq(templatePublications.id, input.publicationId),
          eq(templatePublications.reviewStatus, "pending")
        ))
        .returning({ id: templatePublications.id })
      return approved
        ? { kind: "approved", id: approved.id, publicationState: "current" }
        : { kind: "not-pending" }
    },
    async rejectPendingPublication(input) {
      const [rejected] = await tx
        .update(templatePublications)
        .set({
          reviewStatus: input.reviewStatus,
          imageObjectId: input.imageObjectId,
          reviewedBy: input.adminUserId,
          reviewedAt: input.reviewedAt,
          reviewReason: input.reviewReason,
        })
        .where(eq(templatePublications.id, input.publicationId))
        .returning({ id: templatePublications.id })
      return rejected
    },
  }))
}
