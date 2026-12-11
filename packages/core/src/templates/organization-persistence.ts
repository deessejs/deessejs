import { CoreInternalError } from "../errors/index.js"
import { findOrganizationTemplateForSubmission, listCurrentOrganizationTemplatePublicationRows, listOrganizationTemplatePublicationRows, listOrganizationTemplateRows, withOrganizationTemplateMutation } from "@workspace/database/queries/organization/templates"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { findOrganizationForMemberById } from "../organization/membership.js"
import type { TemplateSourceAdapter } from "@workspace/registry/v1"
import { acquireTemplateRepository, type TemplateRepositoryProvider } from "./repository-acquisition.js"
import { InvalidTemplateSourceError } from "./repository-source.js"
import { storeTemplateRepositoryPreview } from "./repository-preview.js"
import type { TemplateImageStorageProvider } from "./storage-port.js"

export async function listOrganizationTemplates(organizationId: string): Promise<Array<{
  id: string
  slug: string
  name: string
  descriptionOverride: string | null
  owner: string | null
  repo: string | null
  sourceType: "github" | "managed"
  category: string
  labels: string[]
  imageObjectId: string | null
  licenseFallback: string | null
  canonicalUrl: string | null
  repositoryName: string | null
  repositoryDescription: string | null
  snapshotLicense: string | null
  stars: number | null
  fetchedAt: Date | null
}>> {
  return listOrganizationTemplateRows(organizationId)
}

export async function listOrganizationTemplatePublications(templateIds: string[]): Promise<Array<{
  templateId: string
  reviewStatus: "pending" | "approved" | "rejected" | "withdrawn"
  publicationState: "current" | "superseded" | "unpublished" | "removed"
  submittedAt: Date
  reviewReason: string | null
}>> {
  return listOrganizationTemplatePublicationRows(templateIds)
}

export async function listCurrentOrganizationTemplatePublications(templateIds: string[]): Promise<Array<{ id: string; templateId: string }>> {
  return listCurrentOrganizationTemplatePublicationRows(templateIds)
}

export async function getOrganizationTemplateForSubmission(input: { templateId: string; organizationId: string }): Promise<{
  id: string
  slug: string
  name: string
  descriptionOverride: string | null
  owner: string | null
  repo: string | null
  sourceType: "github" | "managed"
  category: string
  labels: string[]
  imageName: string | null
  imageObjectId: string | null
  licenseFallback: string | null
} | null> {
  return findOrganizationTemplateForSubmission(input)
}

export async function createOrganizationTemplate(input: {
  userId: string
  organizationId: string
  repositoryUrl?: string
  repositoryProvider?: TemplateRepositoryProvider
  previewSource?: TemplateSourceAdapter
  previewStorage?: TemplateImageStorageProvider
  template: {
    slug: string
    name: string
    descriptionOverride: string | null
    sourceType: "github" | "managed"
    category: string
    labels: string[]
    licenseFallback: string | null
  }
}): Promise<
  | { kind: "forbidden" }
  | { kind: "duplicate" }
  | { kind: "created"; template: { id: string; slug: string; name: string } }
> {
  const member = await findOrganizationForMemberById(input.userId, input.organizationId)
  if (!member || !hasManagingRole(member.role)) return { kind: "forbidden" }

  let acquired: Awaited<ReturnType<typeof acquireTemplateRepository>> | null = null
  if (input.template.sourceType === "managed") {
    if (input.repositoryUrl) throw new InvalidTemplateSourceError()
  } else {
    if (!input.repositoryUrl) throw new InvalidTemplateSourceError()
    if (!input.repositoryProvider) throw new CoreInternalError("Template repository provider is unavailable.")
    acquired = await acquireTemplateRepository(input.repositoryUrl, input.repositoryProvider)
  }
  let repositoryPreview: string | null = null
  if (acquired) {
    if (!input.previewSource || !input.previewStorage) throw new CoreInternalError("Template preview storage is unavailable.")
    repositoryPreview = await storeTemplateRepositoryPreview(
      { owner: acquired.owner, repo: acquired.repo },
      { source: input.previewSource, storage: input.previewStorage }
    )
  }

  return withOrganizationTemplateMutation(async (transaction) => {
    const role = await transaction.findManagingMemberRole(input.userId, input.organizationId)
    if (!role || !hasManagingRole(role)) return { kind: "forbidden" }
    if (await transaction.findDuplicateTemplate(input.organizationId, input.template.slug)) return { kind: "duplicate" }
    const template = await transaction.insertTemplate({
      organizationId: input.organizationId,
      template: {
        ...input.template,
        owner: acquired?.owner ?? null,
        repo: acquired?.repo ?? null,
        access: "free",
        imageName: null,
        sortOrder: 0,
      },
    })
    if (!template) throw new CoreInternalError("Template insert returned no row.")
    if (acquired) {
      await transaction.insertSnapshot(template.id, {
        ...acquired.snapshot,
        previewImageObjectId: repositoryPreview,
      })
    }
    return { kind: "created", template }
  })
}

export interface SubmitOrganizationTemplateInput {
  userId: string
  organizationId: string
  organizationSlug: string
  organizationName: string
  templateId: string
  sourceCommit: string
  previewImageObjectId: string | null
  submittedBy: string
  distributionRightsConfirmed: boolean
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
}

export async function persistOrganizationTemplateSubmission(input: SubmitOrganizationTemplateInput): Promise<
  | { kind: "forbidden" }
  | { kind: "not-found" }
  | { kind: "pending" }
  | { kind: "created"; publication: { id: string; sourceCommit: string } }
> {
  return withOrganizationTemplateMutation(async (transaction) => {
    const role = await transaction.findManagingMemberRole(input.userId, input.organizationId)
    if (!role || !hasManagingRole(role)) return { kind: "forbidden" }
    const template = await transaction.lockTemplateForSubmission(input.templateId, input.organizationId)
    if (!template) return { kind: "not-found" }
    if (await transaction.hasPendingPublication(input.templateId)) return { kind: "pending" }
    const publication = await transaction.insertPublication({
      templateId: input.templateId,
      organizationId: input.organizationId,
      organizationSlug: input.organizationSlug,
      organizationName: input.organizationName,
      submittedBy: input.submittedBy,
      sourceCommit: input.sourceCommit,
      previewImageObjectId: input.previewImageObjectId,
      publication: input.publication,
      imageObjectId: template.imageObjectId,
      distributionRightsConfirmed: input.distributionRightsConfirmed,
      reviewStatus: "pending",
      publicationState: "unpublished",
    })
    if (!publication) throw new CoreInternalError("Template publication insert returned no row.")
    return { kind: "created", publication }
  })
}

export async function withdrawOrganizationTemplateSubmission(input: {
  userId: string
  organizationId: string
  templateId: string
}): Promise<{ kind: "forbidden" } | { kind: "not-pending" } | { kind: "withdrawn"; id: string }> {
  return withOrganizationTemplateMutation(async (transaction) => {
    const role = await transaction.findManagingMemberRole(input.userId, input.organizationId)
    if (!role || !hasManagingRole(role)) return { kind: "forbidden" }
    const pending = await transaction.findPendingPublication(input.templateId, input.organizationId)
    if (!pending) return { kind: "not-pending" }
    const targetTemplateId = await transaction.findPublicationTemplateId(pending.id)
    if (!targetTemplateId) return { kind: "not-pending" }
    if (!(await transaction.lockTemplateById(targetTemplateId))) {
      return { kind: "not-pending" }
    }
    const publication = await transaction.lockPendingPublication(pending.id)
    if (!publication) return { kind: "not-pending" }
    await transaction.withdrawPublication({ publicationId: pending.id, reviewStatus: "withdrawn", imageObjectId: null })
    if (publication.imageObjectId) {
      const references = await transaction.getImageReferenceState(publication.imageObjectId)
      if (!references.hasWorkingReference && !references.hasCurrentPublication && !references.hasPendingPublication) {
        await transaction.markImageForCleanup(publication.imageObjectId, new Date())
      }
    }
    return { kind: "withdrawn", id: publication.id }
  })
}

export async function unpublishOrganizationTemplate(input: {
  userId: string
  organizationId: string
  templateId: string
  publicationId: string
  removedAt: Date
}): Promise<{ kind: "forbidden" } | { kind: "not-found" } | { kind: "not-current" } | { kind: "removed"; id: string }> {
  return withOrganizationTemplateMutation(async (transaction) => {
    const role = await transaction.findManagingMemberRole(input.userId, input.organizationId)
    if (!role || !hasManagingRole(role)) return { kind: "forbidden" }
    if (!(await transaction.lockOrganizationTemplate(input.templateId, input.organizationId))) return { kind: "not-found" }
    const publication = await transaction.lockPublication({ publicationId: input.publicationId, templateId: input.templateId, organizationId: input.organizationId })
    if (publication?.reviewStatus === "approved" && publication.publicationState === "removed") {
      return { kind: "removed", id: publication.id }
    }
    if (!publication || publication.reviewStatus !== "approved" || publication.publicationState !== "current") {
      return { kind: "not-current" }
    }
    const removed = await transaction.removePublication({
      publicationId: publication.id,
      userId: input.userId,
      removedAt: input.removedAt,
      removalReason: "Unpublished by an organization manager.",
      publicationState: "removed",
    })
    return removed ? { kind: "removed", id: removed.id } : { kind: "not-current" }
  })
}
