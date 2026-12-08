import { ORPCError } from "@orpc/server"
import { and, asc, eq, inArray, max } from "drizzle-orm"
import { z } from "zod"
import {
  db,
  templateRepositorySnapshots,
  templatePublications,
  templates,
  user,
} from "@workspace/database"
import type { NewTemplateRow } from "@workspace/database"
import { TEMPLATE_IMAGE_FILENAMES } from "@workspace/core/templates/image-names"
import { CATEGORY_SLUGS } from "@workspace/core/templates/labels"
import {
  acquireTemplateRepository,
  InvalidTemplateSourceError,
  TemplateSourceFetchError,
  storeTemplateRepositoryPreview,
  deleteUnreferencedTemplateDraft,
  TemplateDeleteUnavailableError,
} from "@workspace/core/templates"
import { adminProcedure } from "../../admin-middleware.js"
import { API_BASE_PATH } from "../../../constants/base-path.js"
import { serverEnv } from "@workspace/env/server"
import { getManagedTemplateReleaseSummaries } from "@workspace/core/managed-releases/providers"
import { getAvatarStorage } from "@workspace/core/avatars/storage"
import { githubTemplateRepositoryProvider } from "@workspace/core/integrations/github"
import { createGitHubTemplateSourceAdapter } from "@workspace/registry/v1"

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
  .handler(async () => {
    const rows = await db
      .select({
        id: templates.id,
        slug: templates.slug,
        name: templates.name,
        descriptionOverride: templates.descriptionOverride,
        owner: templates.owner,
        repo: templates.repo,
        sourceType: templates.sourceType,
        category: templates.category,
        labels: templates.labels,
        licenseFallback: templates.licenseFallback,
        access: templates.access,
        imageName: templates.imageName,
        imageObjectId: templates.imageObjectId,
        repositoryName: templateRepositorySnapshots.repositoryName,
        canonicalUrl: templateRepositorySnapshots.canonicalUrl,
        stars: templateRepositorySnapshots.stars,
        fetchedAt: templateRepositorySnapshots.fetchedAt,
      })
      .from(templates)
      .leftJoin(
        templateRepositorySnapshots,
        eq(templates.id, templateRepositorySnapshots.templateId)
      )
      .where(eq(templates.ownerType, "platform"))
      .orderBy(asc(templates.sortOrder), asc(templates.slug))

    const managedIds = rows
      .filter((row) => row.sourceType === "managed")
      .map((row) => row.id)
    const releaseSummaries =
      await getManagedTemplateReleaseSummaries(managedIds)
    const publicationRows =
      rows.length > 0
        ? await db
            .select({ templateId: templatePublications.templateId })
            .from(templatePublications)
            .where(
              inArray(
                templatePublications.templateId,
                rows.map((row) => row.id)
              )
            )
        : []
    const templatesWithPublicationHistory = new Set(
      publicationRows.map((row) => row.templateId)
    )
    return {
      templates: rows.map((row) => ({
        ...row,
        installable:
          row.sourceType === "github" || releaseSummaries.has(row.id),
        fetchedAt: row.fetchedAt?.toISOString() ?? null,
        imageUrl: row.imageObjectId
          ? `${serverEnv.API_BASE_URL}${API_BASE_PATH}/images/${row.imageObjectId}`
          : null,
        previewImageUrl: releaseSummaries.get(row.id)?.previewImageUrl ?? null,
        hasPublicationHistory: templatesWithPublicationHistory.has(row.id),
      })),
    }
  })

export const create = adminProcedure
  .errors(templateErrors)
  .input(createTemplateInput)
  .output(createTemplateOutput)
  .handler(async ({ context, input, errors }) => {
    const [existing] = await db
      .select({ id: templates.id })
      .from(templates)
      .where(
        and(eq(templates.slug, input.slug), eq(templates.ownerType, "platform"))
      )
      .limit(1)

    if (existing) throw errors.TEMPLATE_SLUG_CONFLICT()

    let acquired: Awaited<ReturnType<typeof acquireTemplateRepository>> | null =
      null
    try {
      if (input.sourceType === "github") {
        if (!input.repositoryUrl) throw new InvalidTemplateSourceError()
        acquired = await acquireTemplateRepository(
          input.repositoryUrl,
          githubTemplateRepositoryProvider
        )
      } else if (input.repositoryUrl) {
        throw new InvalidTemplateSourceError()
      }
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
      return await db.transaction(async (tx) => {
        // Re-read the live role after GitHub acquisition and immediately
        // before the short database transaction writes either row.
        const [actor] = await tx
          .select({ role: user.role })
          .from(user)
          .where(and(eq(user.id, context.user.id), eq(user.role, "admin")))
          .limit(1)

        if (!actor) throw new ORPCError("FORBIDDEN")

        const [duplicate] = await tx
          .select({ id: templates.id })
          .from(templates)
          .where(
            and(
              eq(templates.slug, input.slug),
              eq(templates.ownerType, "platform")
            )
          )
          .limit(1)
        if (duplicate) throw errors.TEMPLATE_SLUG_CONFLICT()

        const [order] = await tx
          .select({ maximum: max(templates.sortOrder) })
          .from(templates)
          .where(eq(templates.ownerType, "platform"))
        const sortOrder = (order?.maximum ?? -1) + 1

        const values: NewTemplateRow = {
          slug: input.slug,
          ownerType: "platform",
          name: input.name,
          descriptionOverride: input.descriptionOverride || null,
          owner: acquired?.owner ?? null,
          repo: acquired?.repo ?? null,
          sourceType: input.sourceType,
          category: input.category,
          labels: input.labels,
          licenseFallback: input.licenseFallback || null,
          access: input.access,
          imageName: input.imageName ?? null,
          sortOrder,
        }

        const [template] = await tx.insert(templates).values(values).returning({
          id: templates.id,
          slug: templates.slug,
          name: templates.name,
        })

        if (!template) throw new Error("Template insert returned no row.")

        if (acquired)
          await tx.insert(templateRepositorySnapshots).values({
            templateId: template.id,
            ...acquired.snapshot,
            previewImageObjectId: repositoryPreview,
          })

        return template
      })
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
    return db.transaction(async (tx) => {
      const [actor] = await tx
        .select({ id: user.id })
        .from(user)
        .where(and(eq(user.id, context.user.id), eq(user.role, "admin")))
        .limit(1)

      if (!actor) throw new ORPCError("FORBIDDEN")

      const [template] = await tx
        .update(templates)
        .set({
          name: input.name,
          descriptionOverride: input.descriptionOverride || null,
          category: input.category,
          labels: input.labels,
          licenseFallback: input.licenseFallback || null,
          access: input.access,
          imageName: input.imageName,
        })
        .where(
          and(eq(templates.id, input.id), eq(templates.ownerType, "platform"))
        )
        .returning({
          id: templates.id,
          slug: templates.slug,
          name: templates.name,
        })

      if (!template) throw new ORPCError("NOT_FOUND")
      return template
    })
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
    return db.transaction(async (tx) => {
      const [actor] = await tx
        .select({ id: user.id })
        .from(user)
        .where(and(eq(user.id, context.user.id), eq(user.role, "admin")))
        .limit(1)
        .for("share")

      if (!actor) throw new ORPCError("FORBIDDEN")

      try {
        const id = await deleteUnreferencedTemplateDraft(tx, {
          templateId: input.id,
          ownerType: "platform",
        })
        if (!id) throw new ORPCError("NOT_FOUND")
        return { id }
      } catch (error) {
        if (error instanceof TemplateDeleteUnavailableError) {
          throw errors.TEMPLATE_DELETE_UNAVAILABLE()
        }
        throw error
      }
    })
  })

export const adminTemplatesRouter = {
  list,
  create,
  update,
  permanentlyDeleteDraft,
}
