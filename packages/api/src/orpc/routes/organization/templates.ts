import { z } from "zod"
import {
  OrganizationTemplateCreateInputV1,
  OrganizationTemplatesListResponseV1,
} from "@workspace/contracts/v1"
import {
  InvalidTemplateSourceError,
  TemplateSourceFetchError,
} from "@workspace/core/templates"
import {
  createOrganizationAccessDeniedError,
  createTemplateDescriptorInvalidError,
  createTemplateNotFoundError,
  createTemplateSlugInvalidError,
  createTemplateSourceInvalidError,
} from "@workspace/core/errors"
import { authGuard } from "../../middleware/auth-middleware.js"
import { base } from "../../base.js"
import { API_BASE_PATH } from "../../../constants/base-path.js"
import { serverEnv } from "@workspace/env/server"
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

export const list = base
  .input(listInput)
  .errors(accessDeniedErrors)
  .use(authGuard)
  .use(async (options, input) => {
    const org = await options.context.core.organization.findForMember({
      userId: options.context.user.id,
      slug: input.organizationSlug,
    })
    if (!org) throw createOrganizationAccessDeniedError()
    return options.next({
      context: { ...options.context, organization: org },
    })
  })

  .output(OrganizationTemplatesListResponseV1)
  .handler(async ({ context }) => {
    const catalog =
      await context.core.templates.listOrganizationTemplatesForMember({
        userId: context.user.id,
        organizationId: context.organization.id,
      })

    return {
      templates: catalog.templates.map(({ row, installable, previewImageUrl, currentPublicationId, publication }) => {
        return {
          id: row.id,
          slug: row.slug,
          name: row.name,
          description:
            row.descriptionOverride ?? row.repositoryDescription ?? "",
          owner: row.owner,
          repo: row.repo,
          sourceType: row.sourceType,
          installable,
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
          previewImageUrl,
          currentlyPublished: currentPublicationId !== null,
          currentPublicationId,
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
    const org = await options.context.core.organization.findForMember({
      userId: options.context.user.id,
      slug: input.organizationSlug,
    })
    if (!org) throw createOrganizationAccessDeniedError()
    return options.next({
      context: { ...options.context, organization: org },
    })
  })
  .output(createOutput)
  .handler(async ({ context, input, errors }) => {
    try {
      const result = await context.core.templates.createOrganizationTemplate({
        userId: context.user.id,
        organizationId: context.organization.id,
        ...(input.repositoryUrl ? { repositoryUrl: input.repositoryUrl } : {}),
        repositoryProvider: githubTemplateRepositoryProvider,
        previewSource: createGitHubTemplateSourceAdapter(),
        previewStorage: () => getAvatarStorage(),
        template: {
          slug: input.slug,
          name: input.name,
          descriptionOverride: input.descriptionOverride || null,
          sourceType: input.sourceType,
          category: input.category,
          labels: input.labels,
          licenseFallback: input.licenseFallback || null,
        },
      })
      if (result.kind === "forbidden") throw createOrganizationAccessDeniedError()
      if (result.kind === "duplicate") throw errors.TEMPLATE_SLUG_CONFLICT()
      return result.template
    } catch (error) {
      if (error instanceof InvalidTemplateSourceError) {
        throw createTemplateSourceInvalidError({
          declaredCode: "TEMPLATE_GITHUB_SOURCE_INVALID",
          safeMessage: "Use a URL to a public GitHub repository.",
        })
      }
      if (error instanceof TemplateSourceFetchError) {
        throw errors.TEMPLATE_GITHUB_FETCH_FAILED()
      }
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

export const submit = base
  .input(submitInput)
  .errors(submissionErrors)
  .use(authGuard)
  .use(async (options, input) => {
    const org = await options.context.core.organization.findForMember({
      userId: options.context.user.id,
      slug: input.organizationSlug,
    })
    if (!org) throw createOrganizationAccessDeniedError()
    return options.next({
      context: { ...options.context, organization: org },
    })
  })
  .output(submissionOutput)
  .handler(async ({ context, input, errors }) => {
    try {
      const result = await context.core.templates.submitOrganizationTemplate({
        userId: context.user.id,
        organizationId: context.organization.id,
        organizationSlug: context.organization.slug,
        organizationName: context.organization.name,
        templateId: input.templateId,
        distributionRightsConfirmed: input.distributionRightsConfirmed,
      }, {
        repositoryProvider: githubTemplateRepositoryProvider,
        previewSource: createGitHubTemplateSourceAdapter(),
        previewStorage: () => getAvatarStorage(),
      })
      if (result.kind === "forbidden" || result.kind === "not-found") throw createOrganizationAccessDeniedError()
      if (result.kind === "pending") throw errors.TEMPLATE_SUBMISSION_CONFLICT()
      if (result.kind === "invalid-source") {
        throw createTemplateSourceInvalidError({
          declaredCode: "TEMPLATE_GITHUB_SOURCE_INVALID",
          safeMessage: "The template must use a public GitHub repository.",
        })
      }
      if (result.kind === "invalid-slug") {
        throw createTemplateSlugInvalidError({
          declaredCode: "TEMPLATE_SLUG_INVALID",
          safeMessage: "Use a lowercase template slug with letters, numbers, and hyphens.",
        })
      }
      if (result.kind === "license-required") throw errors.TEMPLATE_LICENSE_REQUIRED()
      if (result.kind === "invalid-descriptor") {
        throw createTemplateDescriptorInvalidError({
          declaredCode: "TEMPLATE_DESCRIPTOR_INVALID",
          safeMessage: 'The selected commit must contain an installable "deesse-template.json" descriptor.',
        })
      }
      if (result.kind === "fetch-failed") throw errors.TEMPLATE_GITHUB_FETCH_FAILED()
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
    const org = await options.context.core.organization.findForMember({
      userId: options.context.user.id,
      slug: input.organizationSlug,
    })
    if (!org) throw createOrganizationAccessDeniedError()
    return options.next({
      context: { ...options.context, organization: org },
    })
  })
  .output(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, input, errors }) => {
    const result = await context.core.templates.withdrawOrganizationTemplateSubmission({
      userId: context.user.id,
      organizationId: context.organization.id,
      templateId: input.templateId,
    })
    if (result.kind === "forbidden") throw createOrganizationAccessDeniedError()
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
    const org = await options.context.core.organization.findForMember({
      userId: options.context.user.id,
      slug: input.organizationSlug,
    })
    if (!org) throw createOrganizationAccessDeniedError()
    return options.next({
      context: { ...options.context, organization: org },
    })
  })
  .output(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, input, errors }) => {
    const result = await context.core.templates.deleteOrganizationTemplateDraft({
      userId: context.user.id,
      organizationId: context.organization.id,
      templateId: input.templateId,
    })
    if (result.kind === "forbidden")
      throw createOrganizationAccessDeniedError()
    if (result.kind === "not-found") throw createTemplateNotFoundError()
    if (result.kind === "unavailable")
      throw errors.TEMPLATE_DELETE_UNAVAILABLE()
    return { id: result.id }
  })

export const archive = base
  .input(
    z.object({
      organizationSlug: z.string().min(1),
      templateId: z.string().uuid(),
    })
  )
  .errors(accessDeniedErrors)
  .use(authGuard)
  .use(async (options, input) => {
    const org = await options.context.core.organization.findForMember({
      userId: options.context.user.id,
      slug: input.organizationSlug,
    })
    if (!org) throw createOrganizationAccessDeniedError()
    return options.next({
      context: { ...options.context, organization: org },
    })
  })
  .output(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, input, errors }) => {
    const result = await context.core.templates.archiveOrganizationTemplate({
      userId: context.user.id,
      organizationId: context.organization.id,
      templateId: input.templateId,
    })
    if (result.kind === "forbidden")
      throw createOrganizationAccessDeniedError()
    if (result.kind === "not-found") throw createTemplateNotFoundError()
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
    const org = await options.context.core.organization.findForMember({
      userId: options.context.user.id,
      slug: input.organizationSlug,
    })
    if (!org) throw createOrganizationAccessDeniedError()
    return options.next({
      context: { ...options.context, organization: org },
    })
  })
  .output(
    z.object({ id: z.string().uuid(), publicationState: z.literal("removed") })
  )
  .handler(async ({ context, input, errors }) => {
    const result = await context.core.templates.unpublishOrganizationTemplate({
      userId: context.user.id,
      organizationId: context.organization.id,
      templateId: input.templateId,
      publicationId: input.publicationId,
      removedAt: new Date(),
    })
    if (result.kind === "forbidden" || result.kind === "not-found") throw createOrganizationAccessDeniedError()
    if (result.kind === "not-current") throw errors.TEMPLATE_PUBLICATION_NOT_CURRENT()
    return { id: result.id, publicationState: "removed" as const }
  })

export const organizationTemplatesRouter = {
  list,
  create,
  submit,
  withdraw,
  permanentlyDeleteDraft,
  archive,
  unpublish,
}
