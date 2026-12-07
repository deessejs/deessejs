import { ORPCError } from "@orpc/server"
import { z } from "zod"
import {
  OrganizationTemplateCreateInputV1,
  OrganizationTemplatesListResponseV1,
} from "@workspace/contracts/v1"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { hasOrganizationProEntitlement } from "@workspace/auth/organization/entitlement"
import {
  acquireTemplateRepository,
  acquireTemplateRepositoryRevision,
  InvalidTemplateSourceError,
  InvalidTemplatePublicationSourceError,
  TemplateSourceFetchError,
  validateTemplatePublicationSource,
  deleteOrganizationTemplateDraft,
  storeTemplateRepositoryPreview,
  createOrganizationTemplate,
  getOrganizationTemplateForSubmission,
  listCurrentOrganizationTemplatePublications,
  listOrganizationTemplatePublications,
  listOrganizationTemplates,
  submitOrganizationTemplate,
  unpublishOrganizationTemplate,
  withdrawOrganizationTemplateSubmission,
} from "@workspace/core/templates"
import { findOrganizationForMember } from "@workspace/core/organization"
import { authGuard } from "../../auth-middleware.js"
import { base } from "../../base.js"
import { API_BASE_PATH } from "../../../constants/base-path.js"
import { serverEnv } from "@workspace/env/server"
import { getManagedTemplateReleaseSummaries } from "@workspace/core/managed-releases/providers"
import { getAvatarStorage } from "@workspace/core/avatars/storage"
import { githubTemplateRepositoryProvider } from "@workspace/core/integrations/github"
import { createGitHubTemplateSourceAdapter } from "@workspace/registry/v1"

const accessDeniedErrors = {
  ORGANIZATION_ACCESS_DENIED: {
    status: 403,
    message: "You cannot access this organization.",
  },
}

const listInput = z.object({ organizationSlug: z.string().min(1) })

const resolveOrganizationForInput = async (
  userId: string,
  organizationSlug: string
) => findOrganizationForMember(userId, organizationSlug)

async function acquireOrganizationTemplateSource(
  sourceType: "github" | "managed",
  repositoryUrl: string | undefined
) {
  if (sourceType === "managed") {
    if (repositoryUrl) throw new InvalidTemplateSourceError()
    return null
  }
  if (!repositoryUrl) throw new InvalidTemplateSourceError()
  return acquireTemplateRepository(repositoryUrl, githubTemplateRepositoryProvider)
}

export const list = base
  .input(listInput)
  .errors(accessDeniedErrors)
  .use(authGuard)
  .use(async (options, input) => {
    const org = await resolveOrganizationForInput(
      options.context.user.id,
      input.organizationSlug
    )
    if (!org) throw options.errors.ORGANIZATION_ACCESS_DENIED()
    return options.next({
      context: { ...options.context, organization: org },
    })
  })

  .output(OrganizationTemplatesListResponseV1)
  .handler(async ({ context }) => {
    const rows = await listOrganizationTemplates(context.organization.id)
    const currentPublications = await listCurrentOrganizationTemplatePublications(rows.map((row) => row.id))
    const managedIds = rows
      .filter((row) => row.sourceType === "managed")
      .map((row) => row.id)
    const releaseSummaries = await getManagedTemplateReleaseSummaries(
      managedIds,
      {
        includePreviews: await hasOrganizationProEntitlement(
          context.user.id,
          context.organization.id
        ),
      }
    )
    const currentPublicationByTemplate = new Map(
      currentPublications.map((publication) => [
        publication.templateId,
        publication.id,
      ])
    )

    const publications = await listOrganizationTemplatePublications(rows.map((row) => row.id))
    const latestByTemplate = new Map<string, (typeof publications)[number]>()
    for (const publication of publications) {
      if (!latestByTemplate.has(publication.templateId)) {
        latestByTemplate.set(publication.templateId, publication)
      }
    }

    return {
      templates: rows.map((row) => {
        const publication = latestByTemplate.get(row.id)
        return {
          id: row.id,
          slug: row.slug,
          name: row.name,
          description:
            row.descriptionOverride ?? row.repositoryDescription ?? "",
          owner: row.owner,
          repo: row.repo,
          sourceType: row.sourceType,
          installable:
            row.sourceType === "github" || releaseSummaries.has(row.id),
          category: row.category,
          labels: row.labels,
          license: row.licenseFallback ?? row.snapshotLicense ?? "",
          canonicalUrl: row.canonicalUrl,
          repositoryName: row.repositoryName,
          stars: row.stars,
          fetchedAt: row.fetchedAt?.toISOString() ?? null,
          ...(row.imageObjectId
            ? {
                imageUrl: `${serverEnv.API_BASE_URL}${API_BASE_PATH}/images/${row.imageObjectId}`,
              }
            : {}),
          previewImageUrl:
            releaseSummaries.get(row.id)?.previewImageUrl ?? null,
          currentlyPublished: currentPublicationByTemplate.has(row.id),
          currentPublicationId:
            currentPublicationByTemplate.get(row.id) ?? null,
          publication: publication
            ? {
                reviewStatus: publication.reviewStatus,
                publicationState: publication.publicationState,
                submittedAt: publication.submittedAt.toISOString(),
                reviewReason: publication.reviewReason,
              }
            : null,
        }
      }),
    }
  })

const createOutput = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
})

const createErrors = {
  ...accessDeniedErrors,
  TEMPLATE_SLUG_CONFLICT: {
    status: 409,
    message: "This organization already has a template with this slug.",
  },
  TEMPLATE_GITHUB_SOURCE_INVALID: {
    status: 422,
    message: "Use a URL to a public GitHub repository.",
  },
  TEMPLATE_GITHUB_FETCH_FAILED: {
    status: 502,
    message: "GitHub data could not be fetched. Check the URL and try again.",
  },
}

function hasPostgresCode(error: unknown, code: string): boolean {
  let current: unknown = error
  for (let depth = 0; depth < 5; depth += 1) {
    if (typeof current !== "object" || current === null) return false
    if ("code" in current && current.code === code) return true
    current = "cause" in current ? current.cause : null
  }
  return false
}

export const create = base
  .input(OrganizationTemplateCreateInputV1)
  .errors(createErrors)
  .use(authGuard)
  .use(async (options, input) => {
    const org = await resolveOrganizationForInput(
      options.context.user.id,
      input.organizationSlug
    )
    if (!org) throw options.errors.ORGANIZATION_ACCESS_DENIED()
    return options.next({
      context: { ...options.context, organization: org },
    })
  })
  .output(createOutput)
  .handler(async ({ context, input, errors }) => {
    if (!hasManagingRole(context.organization.role)) {
      throw errors.ORGANIZATION_ACCESS_DENIED()
    }

    let acquired: Awaited<ReturnType<typeof acquireTemplateRepository>> | null =
      null
    try {
      acquired = await acquireOrganizationTemplateSource(
        input.sourceType,
        input.repositoryUrl
      )
    } catch (error) {
      if (error instanceof InvalidTemplateSourceError) {
        throw errors.TEMPLATE_GITHUB_SOURCE_INVALID()
      }
      if (error instanceof TemplateSourceFetchError) {
        throw errors.TEMPLATE_GITHUB_FETCH_FAILED()
      }
      throw error
    }

    const repositoryPreview = acquired
      ? await storeTemplateRepositoryPreview(
          { owner: acquired.owner, repo: acquired.repo },
          {
            source: createGitHubTemplateSourceAdapter(),
            storage: () => getAvatarStorage(),
          }
        )
      : null

    try {
      const result = await createOrganizationTemplate({
        userId: context.user.id,
        organizationId: context.organization.id,
        isManagingRole: hasManagingRole,
        template: {
          slug: input.slug,
          name: input.name,
          descriptionOverride: input.descriptionOverride || null,
          owner: acquired?.owner ?? null,
          repo: acquired?.repo ?? null,
          sourceType: input.sourceType,
          category: input.category,
          labels: input.labels,
          licenseFallback: input.licenseFallback || null,
        },
        ...(acquired
          ? {
              snapshot: {
                ...acquired.snapshot,
                previewImageObjectId: repositoryPreview,
              },
            }
          : {}),
      })
      if (result.kind === "forbidden") throw errors.ORGANIZATION_ACCESS_DENIED()
      if (result.kind === "duplicate") throw errors.TEMPLATE_SLUG_CONFLICT()
      return result.template
    } catch (error) {
      if (hasPostgresCode(error, "23505")) {
        throw errors.TEMPLATE_SLUG_CONFLICT()
      }
      throw error
    }
  })

const submitInput = z.object({
  organizationSlug: z.string().min(1),
  templateId: z.string().uuid(),
  distributionRightsConfirmed: z.literal(true),
})

const submissionOutput = z.object({
  id: z.string().uuid(),
  sourceCommit: z.string().regex(/^[a-f0-9]{40}$/),
})

const submissionErrors = {
  ...accessDeniedErrors,
  TEMPLATE_SUBMISSION_CONFLICT: {
    status: 409,
    message: "This template already has a pending publication request.",
  },
  TEMPLATE_SLUG_INVALID: {
    status: 422,
    message:
      "Use a lowercase template slug with letters, numbers, and hyphens.",
  },
  TEMPLATE_LICENSE_REQUIRED: {
    status: 422,
    message: "A repository license is required before publication review.",
  },
  TEMPLATE_GITHUB_SOURCE_INVALID: {
    status: 422,
    message: "The template must use a public GitHub repository.",
  },
  TEMPLATE_GITHUB_FETCH_FAILED: {
    status: 502,
    message: "GitHub could not provide a fixed source revision. Try again.",
  },
  TEMPLATE_DESCRIPTOR_INVALID: {
    status: 422,
    message:
      'The selected commit must contain an installable "deesse-template.json" descriptor.',
  },
}

function hasPublicGithubSource(template: {
  sourceType: "github" | "managed"
  owner: string | null
  repo: string | null
}): boolean {
  return (
    template.sourceType === "github" &&
    Boolean(template.owner) &&
    Boolean(template.repo)
  )
}

async function acquirePublicTemplateSource(
  repositoryUrl: string,
  errors: { invalidSource: () => Error; fetchFailed: () => Error }
) {
  try {
    return await acquireTemplateRepositoryRevision(
      repositoryUrl,
      githubTemplateRepositoryProvider
    )
  } catch (error) {
    if (error instanceof InvalidTemplateSourceError) {
      throw errors.invalidSource()
    }
    if (error instanceof TemplateSourceFetchError) {
      throw errors.fetchFailed()
    }
    throw error
  }
}

export const submit = base
  .input(submitInput)
  .errors(submissionErrors)
  .use(authGuard)
  .use(async (options, input) => {
    const org = await resolveOrganizationForInput(
      options.context.user.id,
      input.organizationSlug
    )
    if (!org) throw options.errors.ORGANIZATION_ACCESS_DENIED()
    return options.next({
      context: { ...options.context, organization: org },
    })
  })
  .output(submissionOutput)
  .handler(async ({ context, input, errors }) => {
    if (!hasManagingRole(context.organization.role)) {
      throw errors.ORGANIZATION_ACCESS_DENIED()
    }

    const template = await getOrganizationTemplateForSubmission({
      templateId: input.templateId,
      organizationId: context.organization.id,
    })

    if (!template) throw errors.ORGANIZATION_ACCESS_DENIED()
    if (!hasPublicGithubSource(template)) {
      throw errors.TEMPLATE_GITHUB_SOURCE_INVALID()
    }
    if (!/^[a-z0-9](?:[a-z0-9-]{0,98}[a-z0-9])?$/.test(template.slug)) {
      throw errors.TEMPLATE_SLUG_INVALID()
    }

    const acquired = await acquirePublicTemplateSource(
      `https://github.com/${template.owner}/${template.repo}`,
      {
        invalidSource: () => errors.TEMPLATE_GITHUB_SOURCE_INVALID(),
        fetchFailed: () => errors.TEMPLATE_GITHUB_FETCH_FAILED(),
      }
    )

    const license = template.licenseFallback ?? acquired.snapshot.license
    if (!license?.trim()) throw errors.TEMPLATE_LICENSE_REQUIRED()

    try {
      await validateTemplatePublicationSource(
        acquired.owner,
        acquired.repo,
        acquired.sourceCommit
      )
    } catch (error) {
      if (error instanceof InvalidTemplatePublicationSourceError) {
        throw errors.TEMPLATE_DESCRIPTOR_INVALID()
      }
      throw errors.TEMPLATE_GITHUB_FETCH_FAILED()
    }

    const repositoryPreview = await storeTemplateRepositoryPreview(
      { owner: acquired.owner, repo: acquired.repo },
      {
        source: createGitHubTemplateSourceAdapter(),
        storage: () => getAvatarStorage(),
      }
    )

    try {
      const result = await submitOrganizationTemplate({
        userId: context.user.id,
        organizationId: context.organization.id,
        organizationSlug: context.organization.slug,
        organizationName: context.organization.name,
        templateId: template.id,
        sourceCommit: acquired.sourceCommit,
        previewImageObjectId: repositoryPreview,
        submittedBy: context.user.id,
        distributionRightsConfirmed: input.distributionRightsConfirmed,
        isManagingRole: hasManagingRole,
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
      if (result.kind === "forbidden" || result.kind === "not-found") throw errors.ORGANIZATION_ACCESS_DENIED()
      if (result.kind === "pending") throw errors.TEMPLATE_SUBMISSION_CONFLICT()
      return result.publication
    } catch (error) {
      if (hasPostgresCode(error, "23505")) {
        throw errors.TEMPLATE_SUBMISSION_CONFLICT()
      }
      throw error
    }
  })

export const withdraw = base
  .input(
    z.object({
      organizationSlug: z.string().min(1),
      templateId: z.string().uuid(),
    })
  )
  .errors({
    ...accessDeniedErrors,
    TEMPLATE_SUBMISSION_NOT_PENDING: {
      status: 409,
      message: "There is no pending publication request to withdraw.",
    },
  })
  .use(authGuard)
  .use(async (options, input) => {
    const org = await resolveOrganizationForInput(
      options.context.user.id,
      input.organizationSlug
    )
    if (!org) throw options.errors.ORGANIZATION_ACCESS_DENIED()
    return options.next({
      context: { ...options.context, organization: org },
    })
  })
  .output(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, input, errors }) => {
    if (!hasManagingRole(context.organization.role)) {
      throw errors.ORGANIZATION_ACCESS_DENIED()
    }

    const result = await withdrawOrganizationTemplateSubmission({
      userId: context.user.id,
      organizationId: context.organization.id,
      templateId: input.templateId,
      isManagingRole: hasManagingRole,
    })
    if (result.kind === "forbidden") throw errors.ORGANIZATION_ACCESS_DENIED()
    if (result.kind === "not-pending") throw errors.TEMPLATE_SUBMISSION_NOT_PENDING()
    return { id: result.id }
  })

export const permanentlyDeleteDraft = base
  .input(
    z.object({
      organizationSlug: z.string().min(1),
      templateId: z.string().uuid(),
    })
  )
  .errors({
    ...accessDeniedErrors,
    TEMPLATE_DELETE_UNAVAILABLE: {
      status: 409,
      message:
        "Only an unpublished managed draft with no publication history or stored dependencies can be permanently deleted.",
    },
  })
  .use(authGuard)
  .use(async (options, input) => {
    const org = await resolveOrganizationForInput(
      options.context.user.id,
      input.organizationSlug
    )
    if (!org) throw options.errors.ORGANIZATION_ACCESS_DENIED()
    return options.next({
      context: { ...options.context, organization: org },
    })
  })
  .output(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, input, errors }) => {
    if (!hasManagingRole(context.organization.role)) {
      throw errors.ORGANIZATION_ACCESS_DENIED()
    }

    const result = await deleteOrganizationTemplateDraft({
      userId: context.user.id,
      organizationId: context.organization.id,
      templateId: input.templateId,
    })
    if (result.kind === "forbidden")
      throw errors.ORGANIZATION_ACCESS_DENIED()
    if (result.kind === "not-found") throw new ORPCError("NOT_FOUND")
    if (result.kind === "unavailable")
      throw errors.TEMPLATE_DELETE_UNAVAILABLE()
    return { id: result.id }
  })

const unpublishInput = z.object({
  organizationSlug: z.string().min(1),
  templateId: z.string().uuid(),
  publicationId: z.string().uuid(),
})

export const unpublish = base
  .input(unpublishInput)
  .errors({
    ...accessDeniedErrors,
    TEMPLATE_PUBLICATION_NOT_CURRENT: {
      status: 409,
      message: "This publication is no longer current.",
    },
  })
  .use(authGuard)
  .use(async (options, input) => {
    const org = await resolveOrganizationForInput(
      options.context.user.id,
      input.organizationSlug
    )
    if (!org) throw options.errors.ORGANIZATION_ACCESS_DENIED()
    return options.next({
      context: { ...options.context, organization: org },
    })
  })
  .output(
    z.object({ id: z.string().uuid(), publicationState: z.literal("removed") })
  )
  .handler(async ({ context, input, errors }) => {
    if (!hasManagingRole(context.organization.role)) {
      throw errors.ORGANIZATION_ACCESS_DENIED()
    }

    const result = await unpublishOrganizationTemplate({
      userId: context.user.id,
      organizationId: context.organization.id,
      templateId: input.templateId,
      publicationId: input.publicationId,
      removedAt: new Date(),
      isManagingRole: hasManagingRole,
    })
    if (result.kind === "forbidden" || result.kind === "not-found") throw errors.ORGANIZATION_ACCESS_DENIED()
    if (result.kind === "not-current") throw errors.TEMPLATE_PUBLICATION_NOT_CURRENT()
    return { id: result.id, publicationState: "removed" as const }
  })

export const organizationTemplatesRouter = {
  list,
  create,
  submit,
  withdraw,
  permanentlyDeleteDraft,
  unpublish,
}
