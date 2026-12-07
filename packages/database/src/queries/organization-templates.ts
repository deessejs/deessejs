import { and, asc, desc, eq, inArray } from "drizzle-orm"
import { db } from "../client.js"
import { member, organization, storageObjects, templatePublications, templateRepositorySnapshots, templates } from "../schema/index.js"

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
    eq(templates.organizationId, organizationId)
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
    eq(templates.organizationId, input.organizationId)
  )).limit(1)
  return row ?? null
}

export async function createOrganizationTemplate(input: {
  userId: string
  organizationId: string
  isManagingRole(role: string): boolean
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
  }
  snapshot?: {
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
  }
}): Promise<{ kind: "forbidden" } | { kind: "duplicate" } | { kind: "created"; template: { id: string; slug: string; name: string } }> {
  return db.transaction(async (tx) => {
    const [actor] = await tx.select({ role: member.role }).from(member).innerJoin(organization, eq(member.organizationId, organization.id)).where(and(
      eq(member.userId, input.userId),
      eq(organization.id, input.organizationId)
    )).limit(1)
    if (!actor || !input.isManagingRole(actor.role)) return { kind: "forbidden" }
    const [duplicate] = await tx.select({ id: templates.id }).from(templates).where(and(
      eq(templates.ownerType, "organization"),
      eq(templates.organizationId, input.organizationId),
      eq(templates.slug, input.template.slug)
    )).limit(1)
    if (duplicate) return { kind: "duplicate" }
    const [template] = await tx.insert(templates).values({
      ownerType: "organization",
      organizationId: input.organizationId,
      ...input.template,
      access: "free",
      imageName: null,
      sortOrder: 0,
    }).returning({ id: templates.id, slug: templates.slug, name: templates.name })
    if (!template) throw new Error("Template insert returned no row.")
    if (input.snapshot) await tx.insert(templateRepositorySnapshots).values({
      templateId: template.id,
      ...input.snapshot,
    })
    return { kind: "created", template }
  })
}

export async function submitOrganizationTemplatePublication(input: {
  userId: string
  organizationId: string
  organizationSlug: string
  organizationName: string
  templateId: string
  sourceCommit: string
  previewImageObjectId: string | null
  submittedBy: string
  distributionRightsConfirmed: boolean
  isManagingRole(role: string): boolean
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
}): Promise<{ kind: "forbidden" | "not-found" | "pending" } | { kind: "created"; publication: { id: string; sourceCommit: string } }> {
  return db.transaction(async (tx) => {
    const [actor] = await tx.select({ role: member.role }).from(member).innerJoin(organization, eq(member.organizationId, organization.id)).where(and(
      eq(member.userId, input.userId), eq(organization.id, input.organizationId)
    )).limit(1)
    if (!actor || !input.isManagingRole(actor.role)) return { kind: "forbidden" }
    const [lockedTemplate] = await tx.select({ imageObjectId: templates.imageObjectId }).from(templates).where(and(
      eq(templates.id, input.templateId), eq(templates.ownerType, "organization"), eq(templates.organizationId, input.organizationId)
    )).for("update").limit(1)
    if (!lockedTemplate) return { kind: "not-found" }
    const [pending] = await tx.select({ id: templatePublications.id }).from(templatePublications).where(and(
      eq(templatePublications.templateId, input.templateId), eq(templatePublications.reviewStatus, "pending")
    )).limit(1)
    if (pending) return { kind: "pending" }
    const [publication] = await tx.insert(templatePublications).values({
      templateId: input.templateId,
      organizationId: input.organizationId,
      organizationSlug: input.organizationSlug,
      organizationName: input.organizationName,
      submittedBy: input.submittedBy,
      sourceCommit: input.sourceCommit,
      previewImageObjectId: input.previewImageObjectId,
      ...input.publication,
      imageObjectId: lockedTemplate.imageObjectId,
      distributionRightsConfirmed: input.distributionRightsConfirmed,
    }).returning({ id: templatePublications.id, sourceCommit: templatePublications.sourceCommit })
    if (!publication) throw new Error("Template publication insert returned no row.")
    return { kind: "created", publication }
  })
}

export async function withdrawOrganizationTemplatePublication(input: {
  userId: string
  organizationId: string
  templateId: string
  isManagingRole(role: string): boolean
}): Promise<{ kind: "forbidden" | "not-pending" } | { kind: "withdrawn"; id: string }> {
  return db.transaction(async (tx) => {
    const [actor] = await tx.select({ role: member.role }).from(member).innerJoin(organization, eq(member.organizationId, organization.id)).where(and(
      eq(member.userId, input.userId), eq(organization.id, input.organizationId)
    )).limit(1)
    if (!actor || !input.isManagingRole(actor.role)) return { kind: "forbidden" }
    const [pending] = await tx.select({ id: templatePublications.id }).from(templatePublications).where(and(
      eq(templatePublications.templateId, input.templateId), eq(templatePublications.organizationId, input.organizationId), eq(templatePublications.reviewStatus, "pending")
    )).limit(1)
    if (!pending) return { kind: "not-pending" }
    const [target] = await tx.select({ templateId: templatePublications.templateId }).from(templatePublications).where(eq(templatePublications.id, pending.id)).limit(1)
    if (!target) return { kind: "not-pending" }
    await tx.select({ id: templates.id }).from(templates).where(eq(templates.id, target.templateId)).for("update").limit(1)
    const [existing] = await tx.select({ id: templatePublications.id, imageObjectId: templatePublications.imageObjectId }).from(templatePublications).where(and(
      eq(templatePublications.id, pending.id), eq(templatePublications.reviewStatus, "pending")
    )).for("update").limit(1)
    if (!existing) return { kind: "not-pending" }
    await tx.update(templatePublications).set({ reviewStatus: "withdrawn", imageObjectId: null }).where(eq(templatePublications.id, pending.id))
    if (existing.imageObjectId) {
      const [working] = await tx.select({ id: templates.id }).from(templates).where(eq(templates.imageObjectId, existing.imageObjectId)).limit(1)
      const references = await tx.select({ publicationState: templatePublications.publicationState, reviewStatus: templatePublications.reviewStatus }).from(templatePublications).where(eq(templatePublications.imageObjectId, existing.imageObjectId))
      const hasActiveReference = Boolean(working) || references.some((item) => item.publicationState === "current" || item.reviewStatus === "pending")
      if (!hasActiveReference) await tx.update(storageObjects).set({ state: "delete_pending", cleanupAfter: new Date() }).where(eq(storageObjects.id, existing.imageObjectId))
    }
    return { kind: "withdrawn", id: existing.id }
  })
}

export async function unpublishOrganizationTemplatePublication(input: {
  userId: string
  organizationId: string
  templateId: string
  publicationId: string
  removedAt: Date
  isManagingRole(role: string): boolean
}): Promise<{ kind: "forbidden" | "not-found" | "not-current" } | { kind: "removed"; id: string }> {
  return db.transaction(async (tx) => {
    const [actor] = await tx.select({ role: member.role }).from(member).innerJoin(organization, eq(member.organizationId, organization.id)).where(and(
      eq(member.userId, input.userId), eq(organization.id, input.organizationId)
    )).limit(1)
    if (!actor || !input.isManagingRole(actor.role)) return { kind: "forbidden" }
    const [template] = await tx.select({ id: templates.id }).from(templates).where(and(
      eq(templates.id, input.templateId), eq(templates.ownerType, "organization"), eq(templates.organizationId, input.organizationId)
    )).for("update").limit(1)
    if (!template) return { kind: "not-found" }
    const [publication] = await tx.select({ id: templatePublications.id, reviewStatus: templatePublications.reviewStatus, publicationState: templatePublications.publicationState }).from(templatePublications).where(and(
      eq(templatePublications.id, input.publicationId), eq(templatePublications.templateId, template.id), eq(templatePublications.organizationId, input.organizationId)
    )).for("update").limit(1)
    if (publication?.reviewStatus === "approved" && publication.publicationState === "removed") return { kind: "removed", id: publication.id }
    if (!publication || publication.reviewStatus !== "approved" || publication.publicationState !== "current") return { kind: "not-current" }
    const [removed] = await tx.update(templatePublications).set({
      publicationState: "removed", removedBy: input.userId, removedAt: input.removedAt, removalReason: "Unpublished by an organization manager."
    }).where(and(
      eq(templatePublications.id, publication.id), eq(templatePublications.reviewStatus, "approved"), eq(templatePublications.publicationState, "current")
    )).returning({ id: templatePublications.id })
    return removed ? { kind: "removed", id: removed.id } : { kind: "not-current" }
  })
}
