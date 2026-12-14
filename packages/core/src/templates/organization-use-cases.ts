import { hasManagingRole } from "@workspace/auth/organization/roles"
import { hasOrganizationProEntitlement } from "@workspace/auth/organization/entitlement"
import type { TemplateSourceAdapter } from "@workspace/registry/v1"
import { getManagedTemplateReleaseSummaries } from "@/managed-releases/providers.js"
import { findOrganizationForMemberById } from "@/organization/membership.js"
import {
  acquireTemplateRepositoryRevision,
  TemplateSourceFetchError,
  type TemplateRepositoryProvider,
} from "@/templates/repository-acquisition.js"
import { InvalidTemplateSourceError } from "@/templates/repository-source.js"
import {
  getOrganizationTemplateForSubmission,
  listCurrentOrganizationTemplatePublications,
  listOrganizationTemplatePublications,
  listOrganizationTemplates,
  persistOrganizationTemplateSubmission,
} from "@/templates/organization-persistence.js"
import { storeTemplateRepositoryPreview } from "@/templates/repository-preview.js"
import { InvalidTemplatePublicationSourceError, validateTemplatePublicationSource } from "@/templates/validate-publication-source.js"
import type { TemplateImageStorageProvider } from "@/templates/storage-port.js"

export async function listOrganizationTemplatesForMember(input: {
  userId: string
  organizationId: string
}): Promise<{
  templates: Array<{
    row: Awaited<ReturnType<typeof listOrganizationTemplates>>[number]
    installable: boolean
    previewImageUrl: string | null
    currentPublicationId: string | null
    publication: {
      reviewStatus: "pending" | "approved" | "rejected" | "withdrawn"
      publicationState: "current" | "superseded" | "unpublished" | "removed"
      submittedAt: Date
      reviewReason: string | null
    } | null
  }>
}> {
  const rows = await listOrganizationTemplates(input.organizationId)
  const currentPublications = await listCurrentOrganizationTemplatePublications(rows.map((row) => row.id))
  const managedIds = rows.filter((row) => row.sourceType === "managed").map((row) => row.id)
  const includePreviews = await hasOrganizationProEntitlement(input.userId, input.organizationId)
  const releaseSummaries = await getManagedTemplateReleaseSummaries(managedIds, { includePreviews })
  const publications = await listOrganizationTemplatePublications(rows.map((row) => row.id))

  const currentPublicationByTemplate = new Map(
    currentPublications.map((publication) => [publication.templateId, publication.id])
  )
  const latestByTemplate = new Map<string, (typeof publications)[number]>()
  for (const publication of publications) {
    if (!latestByTemplate.has(publication.templateId)) latestByTemplate.set(publication.templateId, publication)
  }

  return {
    templates: rows.map((row) => {
      const currentPublicationId = currentPublicationByTemplate.get(row.id) ?? null
      const publication = latestByTemplate.get(row.id)
      return {
        row,
        installable: row.sourceType === "github" || releaseSummaries.has(row.id),
        previewImageUrl: releaseSummaries.get(row.id)?.previewImageUrl ?? null,
        currentPublicationId,
        publication: publication
          ? {
              reviewStatus: publication.reviewStatus,
              publicationState: publication.publicationState,
              submittedAt: publication.submittedAt,
              reviewReason: publication.reviewReason,
            }
          : null,
      }
    }),
  }
}

export type SubmitOrganizationTemplateResult =
  | { kind: "forbidden" }
  | { kind: "not-found" }
  | { kind: "pending" }
  | { kind: "invalid-source" }
  | { kind: "invalid-slug" }
  | { kind: "license-required" }
  | { kind: "invalid-descriptor" }
  | { kind: "fetch-failed" }
  | { kind: "created"; publication: { id: string; sourceCommit: string } }

export async function submitOrganizationTemplate(input: {
  userId: string
  organizationId: string
  organizationSlug: string
  organizationName: string
  templateId: string
  distributionRightsConfirmed: boolean
}, dependencies: {
  repositoryProvider: TemplateRepositoryProvider
  previewSource: TemplateSourceAdapter
  previewStorage: TemplateImageStorageProvider
}): Promise<SubmitOrganizationTemplateResult> {
  const member = await findOrganizationForMemberById(input.userId, input.organizationId)
  if (!member || !hasManagingRole(member.role)) return { kind: "forbidden" }

  const template = await getOrganizationTemplateForSubmission({
    templateId: input.templateId,
    organizationId: input.organizationId,
  })
  if (!template) return { kind: "not-found" }
  if (template.sourceType !== "github" || !template.owner || !template.repo) {
    return { kind: "invalid-source" }
  }
  if (!/^[a-z0-9](?:[a-z0-9-]{0,98}[a-z0-9])?$/.test(template.slug)) {
    return { kind: "invalid-slug" }
  }

  let acquired: Awaited<ReturnType<typeof acquireTemplateRepositoryRevision>>
  try {
    acquired = await acquireTemplateRepositoryRevision(
      `https://github.com/${template.owner}/${template.repo}`,
      dependencies.repositoryProvider
    )
  } catch (error) {
    if (error instanceof InvalidTemplateSourceError) return { kind: "invalid-source" }
    if (error instanceof TemplateSourceFetchError) return { kind: "fetch-failed" }
    throw error
  }

  const license = template.licenseFallback ?? acquired.snapshot.license
  if (!license?.trim()) return { kind: "license-required" }

  try {
    await validateTemplatePublicationSource(acquired.owner, acquired.repo, acquired.sourceCommit)
  } catch (error) {
    if (error instanceof InvalidTemplatePublicationSourceError) return { kind: "invalid-descriptor" }
    return { kind: "fetch-failed" }
  }

  const repositoryPreview = await storeTemplateRepositoryPreview(
    { owner: acquired.owner, repo: acquired.repo },
    { source: dependencies.previewSource, storage: dependencies.previewStorage }
  )

  return persistOrganizationTemplateSubmission({
    userId: input.userId,
    organizationId: input.organizationId,
    organizationSlug: input.organizationSlug,
    organizationName: input.organizationName,
    templateId: template.id,
    sourceCommit: acquired.sourceCommit,
    previewImageObjectId: repositoryPreview,
    submittedBy: input.userId,
    distributionRightsConfirmed: input.distributionRightsConfirmed,
    publication: {
      slug: template.slug,
      name: template.name,
      description: template.descriptionOverride ?? acquired.snapshot.repositoryDescription ?? "",
      owner: acquired.owner,
      repo: acquired.repo,
      category: template.category,
      labels: template.labels,
      imageName: template.imageName,
      license,
      repositoryName: acquired.snapshot.repositoryName,
      canonicalUrl: acquired.snapshot.canonicalUrl,
      repositoryDescription: acquired.snapshot.repositoryDescription,
      readme: acquired.snapshot.readme,
      stars: acquired.snapshot.stars,
      repositoryUpdatedAt: acquired.snapshot.repositoryUpdatedAt,
    },
  })
}
