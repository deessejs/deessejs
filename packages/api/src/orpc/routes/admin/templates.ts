import { ORPCError } from "@orpc/server"
import { z } from "zod"
import { TEMPLATE_IMAGE_FILENAMES } from "@workspace/core/templates/image-names"
import { CATEGORY_SLUGS } from "@workspace/core/templates/labels"
import { adminProcedure } from "../../middleware/admin-middleware.js"
import { API_BASE_PATH } from "../../../constants/base-path.js"
import { serverEnv } from "@workspace/env/server"
import { getAvatarStorage } from "@workspace/core/avatars/storage"
import { githubTemplateRepositoryProvider } from "@workspace/core/integrations/github"
import { createGitHubTemplateSourceAdapter } from "@workspace/registry/v1"
import { createTemplateSourceInvalidError } from "@workspace/core/errors"

const adminTemplate = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  descriptionOverride: z.string().nullable(),
  owner: z.string().nullable(),
  repo: z.string().nullable(),
  sourceType: z.enum(["github", "managed"]),
  installable: z.boolean(),
  category: z.string(),
  labels: z.array(z.string()),
  licenseFallback: z.string().nullable(),
  access: z.enum(["free", "paid"]),
  imageName: z.string().nullable(),
  imageUrl: z.string().url().nullable(),
  previewImageUrl: z.string().url().nullable(),
  hasPublicationHistory: z.boolean(),
  repositoryName: z.string().nullable(),
  canonicalUrl: z.string().url().nullable(),
  stars: z.number().int().nonnegative().nullable(),
  fetchedAt: z.string().datetime().nullable(),
})

const adminTemplatesList = z.object({ templates: z.array(adminTemplate) })

export const createTemplateInput = z.object({
  sourceType: z.enum(["github", "managed"]).default("github"),
  repositoryUrl: z.string().trim().min(1).max(2048).optional(),
  slug: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(200),
  descriptionOverride: z.string().trim().max(10000).nullable().optional(),
  category: z.enum(CATEGORY_SLUGS),
  labels: z.array(z.string().trim().min(1).max(64)).max(50),
  licenseFallback: z.string().trim().max(128).nullable().optional(),
  access: z.enum(["free", "paid"]).default("free"),
  imageName: z.enum(TEMPLATE_IMAGE_FILENAMES).nullable().optional(),
})

const createTemplateOutput = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
})

export const updateTemplateInput = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(200),
  descriptionOverride: z.string().trim().max(10000).nullable(),
  category: z.enum(CATEGORY_SLUGS),
  labels: z.array(z.string().trim().min(1).max(64)).max(50),
  licenseFallback: z.string().trim().max(128).nullable(),
  access: z.enum(["free", "paid"]),
  imageName: z.enum(TEMPLATE_IMAGE_FILENAMES).nullable(),
})

const templateErrors = {
  TEMPLATE_SLUG_CONFLICT: {
    status: 409,
    message: "A template with this slug already exists.",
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

export const list = adminProcedure
  .output(adminTemplatesList)
  .handler(async ({ context }) => {
    const listed = await context.core.templates.listAdminPlatformTemplatesForCaller({ userId: context.user.id })
    if (listed.kind === "forbidden") throw new ORPCError("FORBIDDEN")
    const templatesWithPublicationHistory = new Set(listed.publicationIds)
    return {
      templates: listed.rows.map((row) => ({
        ...row,
        fetchedAt: row.fetchedAt?.toISOString() ?? null,
        imageUrl: row.imageObjectId
          ? `${serverEnv.API_BASE_URL}${API_BASE_PATH}/images/${row.imageObjectId}`
          : null,
        hasPublicationHistory: templatesWithPublicationHistory.has(row.id),
      })),
    }
  })

export const create = adminProcedure
  .errors(templateErrors)
  .input(createTemplateInput)
  .output(createTemplateOutput)
  .handler(async ({ context, input, errors }) => {
    try {
      const created = await context.core.templates.createAdminPlatformTemplate({
        userId: context.user.id,
        slug: input.slug,
        name: input.name,
        descriptionOverride: input.descriptionOverride,
        repositoryUrl: input.repositoryUrl,
        sourceType: input.sourceType,
        category: input.category,
        labels: input.labels,
        licenseFallback: input.licenseFallback,
        access: input.access,
        imageName: input.imageName,
      }, {
        repositoryProvider: githubTemplateRepositoryProvider,
        previewSource: createGitHubTemplateSourceAdapter(),
        previewStorage: () => getAvatarStorage(),
      })
      if (created.kind === "forbidden") throw new ORPCError("FORBIDDEN")
      if (created.kind === "conflict") throw errors.TEMPLATE_SLUG_CONFLICT()
      if (created.kind === "invalid-source") {
        throw createTemplateSourceInvalidError({
          declaredCode: "TEMPLATE_GITHUB_SOURCE_INVALID",
          safeMessage: "Use a URL to a public GitHub repository.",
        })
      }
      if (created.kind === "fetch-failed") throw errors.TEMPLATE_GITHUB_FETCH_FAILED()
      return created.row
    } catch (error) {
      if (hasPostgresCode(error, "23505")) {
        throw errors.TEMPLATE_SLUG_CONFLICT()
      }
      throw error
    }
  })

export const update = adminProcedure
  .input(updateTemplateInput)
  .output(createTemplateOutput)
  .handler(async ({ context, input }) => {
    const result = await context.core.templates.updateAdminPlatformTemplate({
      userId: context.user.id,
      id: input.id,
      name: input.name,
      descriptionOverride: input.descriptionOverride || null,
      category: input.category,
      labels: input.labels,
      licenseFallback: input.licenseFallback || null,
      access: input.access,
      imageName: input.imageName,
    })
    if (result.kind === "forbidden") throw new ORPCError("FORBIDDEN")
    if (result.kind === "not-found") throw new ORPCError("NOT_FOUND")
    return result.row
  })

export const permanentlyDeleteDraft = adminProcedure
  .input(z.object({ id: z.string().uuid() }))
  .errors({
    TEMPLATE_DELETE_UNAVAILABLE: {
      status: 409,
      message:
        "Only an unpublished managed draft with no publication history or stored dependencies can be permanently deleted.",
    },
  })
  .output(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, input, errors }) => {
    const result = await context.core.templates.deletePlatformTemplateDraft({
      userId: context.user.id,
      templateId: input.id,
    })
    if (result.kind === "forbidden") throw new ORPCError("FORBIDDEN")
    if (result.kind === "not-found") throw new ORPCError("NOT_FOUND")
    if (result.kind === "unavailable")
      throw errors.TEMPLATE_DELETE_UNAVAILABLE()
    return { id: result.id }
  })

export const archive = adminProcedure
  .input(z.object({ id: z.string().uuid() }))
  .output(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, input }) => {
    const result = await context.core.templates.archivePlatformTemplate({
      userId: context.user.id,
      templateId: input.id,
    })
    if (result.kind === "forbidden") throw new ORPCError("FORBIDDEN")
    if (result.kind === "not-found") throw new ORPCError("NOT_FOUND")
    return { id: result.id }
  })

export const adminTemplatesRouter = {
  list,
  create,
  update,
  archive,
  permanentlyDeleteDraft,
}
