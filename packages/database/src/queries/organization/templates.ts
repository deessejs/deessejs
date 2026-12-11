import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm"

import { db } from "../../client.js"

import { member, organization, storageObjects, templatePublications, templateRepositorySnapshots, templates } from "../../schema/index.js"

export async function listOrganizationTemplateRows(organizationId: string) {
  return db.select({
    id: templates.id,
    slug: templates.slug,
    name: templates.name,
    descriptionOverride: templates.descriptionOverride,
    owner: templates.owner,
    repo: templates.repo,
    sourceType: templates.sourceType,
    category: templates.category,
    labels: templates.labels,
    imageObjectId: templates.imageObjectId,
    licenseFallback: templates.licenseFallback,
    canonicalUrl: templateRepositorySnapshots.canonicalUrl,
    repositoryName: templateRepositorySnapshots.repositoryName,
    repositoryDescription: templateRepositorySnapshots.repositoryDescription,
    snapshotLicense: templateRepositorySnapshots.license,
    stars: templateRepositorySnapshots.stars,
    fetchedAt: templateRepositorySnapshots.fetchedAt,
  }).from(templates).leftJoin(templateRepositorySnapshots, eq(templates.id, templateRepositorySnapshots.templateId)).where(and(
    eq(templates.ownerType, "organization"),
    eq(templates.organizationId, organizationId),
    isNull(templates.archivedAt)
  )).orderBy(asc(templates.name), asc(templates.slug))
}

export async function listOrganizationTemplatePublicationRows(templateIds: string[]) {
  if (!templateIds.length) return []
  return db.select({
    templateId: templatePublications.templateId,
    reviewStatus: templatePublications.reviewStatus,
    publicationState: templatePublications.publicationState,
    submittedAt: templatePublications.submittedAt,
    reviewReason: templatePublications.reviewReason,
  }).from(templatePublications).where(inArray(templatePublications.templateId, templateIds)).orderBy(desc(templatePublications.submittedAt))
}

export async function listCurrentOrganizationTemplatePublicationRows(templateIds: string[]) {
  if (!templateIds.length) return []
  return db.select({
    id: templatePublications.id,
    templateId: templatePublications.templateId,
  }).from(templatePublications).where(and(
    inArray(templatePublications.templateId, templateIds),
    eq(templatePublications.publicationState, "current"),
    eq(templatePublications.reviewStatus, "approved")
  ))
}

export async function findOrganizationTemplateForSubmission(input: { templateId: string; organizationId: string }) {
  const [row] = await db.select({
    id: templates.id,
    slug: templates.slug,
    name: templates.name,
    descriptionOverride: templates.descriptionOverride,
    owner: templates.owner,
    repo: templates.repo,
    sourceType: templates.sourceType,
    category: templates.category,
    labels: templates.labels,
    imageName: templates.imageName,
    imageObjectId: templates.imageObjectId,
    licenseFallback: templates.licenseFallback,
  }).from(templates).where(and(
    eq(templates.id, input.templateId),
    eq(templates.ownerType, "organization"),
    eq(templates.organizationId, input.organizationId),
    isNull(templates.archivedAt)
  )).limit(1)
  return row ?? null
}

export interface OrganizationTemplateMutationTransaction {
  findManagingMemberRole(userId: string, organizationId: string): Promise<string | null>
  findDuplicateTemplate(organizationId: string, slug: string): Promise<boolean>
  insertTemplate(input: {
    organizationId: string
    template: {
      slug: string
      name: string
      descriptionOverride: string | null
      owner: string | null
      repo: string | null
      sourceType: "github" | "managed"
      category: string
      labels: string[]
      licenseFallback: string | null
      access: "free"
      imageName: null
      sortOrder: 0
    }
  }): Promise<{ id: string; slug: string; name: string } | undefined>
  insertSnapshot(templateId: string, snapshot: {
    repositoryName: string
    repositoryDescription: string | null
    canonicalUrl: string
    license: string | null
    topics: string[]
    readme: string | null
    repositoryUpdatedAt: Date | null
    stars: number
    fetchedAt: Date
    previewImageObjectId: string | null
  }): Promise<void>
  lockTemplateForSubmission(templateId: string, organizationId: string): Promise<{ imageObjectId: string | null } | null>
  hasPendingPublication(templateId: string): Promise<boolean>
  insertPublication(input: {
    templateId: string
    organizationId: string
    organizationSlug: string
    organizationName: string
    submittedBy: string
    sourceCommit: string
    previewImageObjectId: string | null
    publication: {
      slug: string
      name: string
      description: string
      owner: string
      repo: string
      category: string
      labels: string[]
      imageName: string | null
      license: string
      repositoryName: string
      canonicalUrl: string
      repositoryDescription: string | null
      readme: string | null
      stars: number
      repositoryUpdatedAt: Date | null
    }
    imageObjectId: string | null
    distributionRightsConfirmed: boolean
    reviewStatus: "pending"
    publicationState: "unpublished"
  }): Promise<{ id: string; sourceCommit: string } | undefined>
  findPendingPublication(templateId: string, organizationId: string): Promise<{ id: string } | null>
  findPublicationTemplateId(publicationId: string): Promise<string | null>
  lockTemplateById(templateId: string): Promise<boolean>
  lockPendingPublication(publicationId: string): Promise<{ id: string; imageObjectId: string | null } | null>
  withdrawPublication(input: { publicationId: string; reviewStatus: "withdrawn"; imageObjectId: null }): Promise<void>
  getImageReferenceState(imageObjectId: string): Promise<{
    hasWorkingReference: boolean
    hasCurrentPublication: boolean
    hasPendingPublication: boolean
  }>
  markImageForCleanup(imageObjectId: string, cleanupAfter: Date): Promise<void>
  lockOrganizationTemplate(templateId: string, organizationId: string): Promise<boolean>
  lockPublication(input: { publicationId: string; templateId: string; organizationId: string }): Promise<{
    id: string
    reviewStatus: "pending" | "approved" | "rejected" | "withdrawn"
    publicationState: "current" | "superseded" | "unpublished" | "removed"
  } | null>
  removePublication(input: { publicationId: string; userId: string; removedAt: Date; removalReason: string; publicationState: "removed" }): Promise<{ id: string } | null>
}

export async function withOrganizationTemplateMutation<T>(
  work: (transaction: OrganizationTemplateMutationTransaction) => Promise<T>
): Promise<T> {
  return db.transaction(async (tx) => work({
    async findManagingMemberRole(userId, organizationId) {
      const [actor] = await tx.select({ role: member.role }).from(member).innerJoin(organization, eq(member.organizationId, organization.id)).where(and(eq(member.userId, userId), eq(organization.id, organizationId))).limit(1)
      return actor?.role ?? null
    },
    async findDuplicateTemplate(organizationId, slug) {
      const [duplicate] = await tx.select({ id: templates.id }).from(templates).where(and(eq(templates.ownerType, "organization"), eq(templates.organizationId, organizationId), eq(templates.slug, slug))).limit(1)
      return duplicate !== undefined
    },
    async insertTemplate(input) {
      const [template] = await tx.insert(templates).values({ ownerType: "organization", organizationId: input.organizationId, ...input.template }).returning({ id: templates.id, slug: templates.slug, name: templates.name })
      return template
    },
    async insertSnapshot(templateId, snapshot) {
      await tx.insert(templateRepositorySnapshots).values({ templateId, ...snapshot })
    },
    async lockTemplateForSubmission(templateId, organizationId) {
      const [template] = await tx.select({ imageObjectId: templates.imageObjectId }).from(templates).where(and(eq(templates.id, templateId), eq(templates.ownerType, "organization"), eq(templates.organizationId, organizationId), isNull(templates.archivedAt))).for("update").limit(1)
      return template ?? null
    },
    async hasPendingPublication(templateId) {
      const [pending] = await tx.select({ id: templatePublications.id }).from(templatePublications).where(and(eq(templatePublications.templateId, templateId), eq(templatePublications.reviewStatus, "pending"))).limit(1)
      return pending !== undefined
    },
    async insertPublication(input) {
      const [publication] = await tx.insert(templatePublications).values({
        templateId: input.templateId,
        organizationId: input.organizationId,
        organizationSlug: input.organizationSlug,
        organizationName: input.organizationName,
        submittedBy: input.submittedBy,
        sourceCommit: input.sourceCommit,
        previewImageObjectId: input.previewImageObjectId,
        ...input.publication,
        imageObjectId: input.imageObjectId,
        distributionRightsConfirmed: input.distributionRightsConfirmed,
        reviewStatus: input.reviewStatus,
        publicationState: input.publicationState,
      }).returning({ id: templatePublications.id, sourceCommit: templatePublications.sourceCommit })
      return publication
    },
    async findPendingPublication(templateId, organizationId) {
      const [pending] = await tx.select({ id: templatePublications.id }).from(templatePublications).where(and(eq(templatePublications.templateId, templateId), eq(templatePublications.organizationId, organizationId), eq(templatePublications.reviewStatus, "pending"))).limit(1)
      return pending ?? null
    },
    async findPublicationTemplateId(publicationId) {
      const [target] = await tx.select({ templateId: templatePublications.templateId }).from(templatePublications).where(eq(templatePublications.id, publicationId)).limit(1)
      return target?.templateId ?? null
    },
    async lockTemplateById(templateId) {
      const [template] = await tx.select({ archivedAt: templates.archivedAt }).from(templates).where(eq(templates.id, templateId)).for("update").limit(1)
      return template !== undefined && template.archivedAt === null
    },
    async lockPendingPublication(publicationId) {
      const [publication] = await tx.select({ id: templatePublications.id, imageObjectId: templatePublications.imageObjectId }).from(templatePublications).where(and(eq(templatePublications.id, publicationId), eq(templatePublications.reviewStatus, "pending"))).for("update").limit(1)
      return publication ?? null
    },
    async withdrawPublication(input) {
      await tx.update(templatePublications).set({ reviewStatus: input.reviewStatus, imageObjectId: input.imageObjectId }).where(eq(templatePublications.id, input.publicationId))
    },
    async getImageReferenceState(imageObjectId) {
      const [working] = await tx.select({ id: templates.id }).from(templates).where(eq(templates.imageObjectId, imageObjectId)).limit(1)
      const [current] = await tx.select({ id: templatePublications.id }).from(templatePublications).where(and(eq(templatePublications.imageObjectId, imageObjectId), eq(templatePublications.publicationState, "current"))).limit(1)
      const [pending] = await tx.select({ id: templatePublications.id }).from(templatePublications).where(and(eq(templatePublications.imageObjectId, imageObjectId), eq(templatePublications.reviewStatus, "pending"))).limit(1)
      return {
        hasWorkingReference: Boolean(working),
        hasCurrentPublication: Boolean(current),
        hasPendingPublication: Boolean(pending),
      }
    },
    async markImageForCleanup(imageObjectId, cleanupAfter) {
      await tx.update(storageObjects).set({ state: "delete_pending", cleanupAfter }).where(eq(storageObjects.id, imageObjectId))
    },
    async lockOrganizationTemplate(templateId, organizationId) {
      const [template] = await tx.select({ id: templates.id }).from(templates).where(and(eq(templates.id, templateId), eq(templates.ownerType, "organization"), eq(templates.organizationId, organizationId), isNull(templates.archivedAt))).for("update").limit(1)
      return template !== undefined
    },
    async lockPublication(input) {
      const [publication] = await tx.select({ id: templatePublications.id, reviewStatus: templatePublications.reviewStatus, publicationState: templatePublications.publicationState }).from(templatePublications).where(and(eq(templatePublications.id, input.publicationId), eq(templatePublications.templateId, input.templateId), eq(templatePublications.organizationId, input.organizationId))).for("update").limit(1)
      return publication ?? null
    },
    async removePublication(input) {
      const [removed] = await tx.update(templatePublications).set({ publicationState: input.publicationState, removedBy: input.userId, removedAt: input.removedAt, removalReason: input.removalReason }).where(and(eq(templatePublications.id, input.publicationId), eq(templatePublications.reviewStatus, "approved"), eq(templatePublications.publicationState, "current"))).returning({ id: templatePublications.id })
      return removed ?? null
    },
  }))
}
