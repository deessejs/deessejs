import { ORPCError } from "@orpc/server"
import { z } from "zod"
import {
  CommunityTemplateV1,
  CommunityTemplatesListResponseV1,
  TemplateV1,
  TemplatesListResponseV1,
} from "@workspace/contracts/v1"
import { base } from "@/orpc/base.js"
import { logger } from "@/constants/logger.js"
import { serverEnv } from "@workspace/env/server"
import { API_BASE_PATH } from "@/constants/base-path.js"
import { recordCommunityListDatabaseRead } from "@/observability/community-list-attribution.js"

function toCommunityTemplate(row: {
  organizationSlug: string
  organizationName: string
  slug: string
  name: string
  description: string
  owner: string
  repo: string
  license: string
  category: string
  labels: string[]
  imageName: string | null
  imageObjectId: string | null
  previewImageObjectId: string | null
  canonicalUrl: string
  repositoryUpdatedAt: Date | null
  stars: number | null
  sourceCommit: string
  readme?: string | null
}): CommunityTemplateV1 {
  return {
    slug: `@${row.organizationSlug}/${row.slug}`,
    name: row.name,
    description: row.description,
    owner: row.owner,
    repo: row.repo,
    license: row.license,
    category: row.category,
    labels: row.labels,
    ...(row.imageObjectId
      ? {
          image: `${serverEnv.API_BASE_URL}${API_BASE_PATH}/images/${row.imageObjectId}`,
        }
      : row.imageName
        ? { image: `/${row.imageName}` }
        : {}),
    ...(row.previewImageObjectId
      ? {
          previewImageUrl: `${serverEnv.API_BASE_URL}${API_BASE_PATH}/images/${row.previewImageObjectId}`,
        }
      : {}),
    cloneUrl: row.canonicalUrl,
    ...(row.readme != null ? { readme: row.readme } : {}),
    ...(row.repositoryUpdatedAt
      ? { updatedAt: row.repositoryUpdatedAt.toISOString() }
      : {}),
    ...(row.stars !== null ? { stars: row.stars } : {}),
    community: true,
    organizationSlug: row.organizationSlug,
    organizationName: row.organizationName,
    templateSlug: row.slug,
    sourceCommit: row.sourceCommit,
  }
}

type PublicTemplateRow = {
  slug: string
  name: string
  descriptionOverride: string | null
  owner: string | null
  repo: string | null
  category: string
  labels: string[]
  licenseFallback: string | null
  imageName: string | null
  imageObjectId: string | null
  previewImageObjectId?: string | null
  repositoryDescription: string | null
  canonicalUrl: string | null
  license: string | null
  readme?: string | null
  repositoryUpdatedAt: Date | null
  stars: number | null
  access: "free" | "paid"
  sourceType?: "github" | "managed"
}

/**
 * Project editorial metadata and an optional GitHub snapshot onto the public
 * V1 contract. Managed-only entries omit GitHub identity and resolve through
 * ready private artifacts instead of repository snapshots.
 */
function toPublicTemplate(
  row: PublicTemplateRow,
  includeManagedRequirement = false
): TemplateV1 {
  return {
    slug: row.slug,
    name: row.name,
    description: row.descriptionOverride ?? row.repositoryDescription ?? "",
    ...(row.owner ? { owner: row.owner } : {}),
    ...(row.repo ? { repo: row.repo } : {}),
    license: row.licenseFallback ?? row.license ?? "",
    category: row.category,
    labels: row.labels,
    access: row.access,
    ...(row.imageObjectId
      ? {
          image: `${serverEnv.API_BASE_URL}${API_BASE_PATH}/images/${row.imageObjectId}`,
        }
      : row.imageName
        ? { image: `/${row.imageName}` }
        : {}),
    ...(row.previewImageObjectId
      ? {
          previewImageUrl: `${serverEnv.API_BASE_URL}${API_BASE_PATH}/images/${row.previewImageObjectId}`,
        }
      : {}),
    ...(row.canonicalUrl ? { cloneUrl: row.canonicalUrl } : {}),
    ...(row.readme !== null ? { readme: row.readme } : {}),
    ...(row.repositoryUpdatedAt
      ? { updatedAt: row.repositoryUpdatedAt.toISOString() }
      : {}),
    ...(row.stars !== null ? { stars: row.stars } : {}),
    ...(includeManagedRequirement && row.access === "paid"
      ? { requiresManaged: true }
      : {}),
    ...(row.sourceType ? { sourceType: row.sourceType } : {}),
    ...(row.sourceType === "managed" ? { requiresManaged: true } : {}),
  }
}

/**
 * E2E test guard:
 *
 * Playwright suites can force the failure / empty paths by sending
 * x-vercel-protection-bypass with the configured automation secret and
 * x-e2e-force-fail ("1" for failure, "2" for an empty catalog). It is
 * closed by default and disabled in production.
 */
export const e2eForceFail = (
  requestHeaders: Headers
): TemplatesListResponseV1 | null => {
  if (process.env.NODE_ENV === "production") return null
  const bypass = requestHeaders.get("x-vercel-protection-bypass")
  const expected = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
  if (!expected || !bypass || bypass !== expected) return null

  const force = requestHeaders.get("x-e2e-force-fail")
  if (force === "1") {
    throw new ORPCError("TEMPLATES_FETCH_FAILED", { status: 502 })
  }
  if (force === "2") return { templates: [] }
  return null
}

export const list = base
  .errors({
    TEMPLATES_FETCH_FAILED: {
      message:
        "Failed to load the templates catalog. Try again in a few minutes.",
    },
  })
  .output(TemplatesListResponseV1)
  .handler(async ({ context }): Promise<TemplatesListResponseV1> => {
    const forced = e2eForceFail(context.headers)
    if (forced !== null) return forced

    try {
      const rows = await context.core.templates.listPlatformTemplateCatalog()

      const managedIds = rows
        .filter((row) => row.sourceType === "managed")
        .map((row) => row.id)
      const releaseSummaries =
        await context.core.managedReleases.getManagedTemplateReleaseSummaries(managedIds)
      return {
        templates: rows.map((row) => {
          const releaseSummary = releaseSummaries.get(row.id)
          return {
            ...toPublicTemplate({ ...row, readme: null }),
            ...(row.sourceType === "managed"
              ? {
                  installable: releaseSummaries.has(row.id),
                  ...(releaseSummary?.previewImageUrl
                    ? { previewImageUrl: releaseSummary.previewImageUrl }
                    : {}),
                }
              : {}),
          }
        }),
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Database query failed"
      logger.error("templates_catalog_fetch_failed", {
        requestId: context.requestId,
        message,
      })
      throw new ORPCError("TEMPLATES_FETCH_FAILED", {
        status: 503,
        message: "Failed to load the templates catalog.",
      })
    }
  })

export const detail = base
  .input(z.object({ slug: z.string().min(1) }))
  .output(TemplateV1.nullable())
  .handler(async ({ input, context }): Promise<TemplateV1 | null> => {
    const row = await context.core.templates.getPlatformTemplateCatalog(input.slug)
    if (!row) return null
    const releaseSummary =
      row.sourceType === "managed"
        ? (await context.core.managedReleases.getManagedTemplateReleaseSummaries([row.id])).get(row.id)
        : undefined
    return {
      ...toPublicTemplate(row, true),
      installable: row.sourceType === "github" || Boolean(releaseSummary),
      ...(releaseSummary?.previewImageUrl
        ? { previewImageUrl: releaseSummary.previewImageUrl }
        : {}),
    }
  })

/** Resolve a catalog slug without loading its GitHub snapshot payload. */
export const resolve = base
  .input(z.object({ slug: z.string().min(1) }))
  .output(
    z
      .object({
        slug: z.string(),
        owner: z.string().nullable(),
        repo: z.string().nullable(),
        sourceType: z.enum(["github", "managed"]),
        access: z.enum(["free", "paid"]),
        requiresManaged: z.boolean(),
      })
      .nullable()
  )
  .handler(async ({ input, context }) => {
    const template = await context.core.templates.resolvePlatformTemplateCatalog(input.slug)

    if (!template) return null
    return {
      slug: template.slug,
      owner: template.owner,
      repo: template.repo,
      sourceType: template.sourceType,
      access: template.access,
      requiresManaged:
        template.sourceType === "managed" || template.access === "paid",
    }
  })

const community = {
  list: base
    .output(CommunityTemplatesListResponseV1)
    .handler(async ({ context }): Promise<CommunityTemplatesListResponseV1> => {
      const rows = await context.core.templates.listCommunityTemplateCatalog()
      recordCommunityListDatabaseRead(
        context.session !== null,
        context.headers.get("x-deesse-community-attempt-id")
      )

      return {
        templates: rows.map((row) => toCommunityTemplate(row)),
      }
    }),

  detail: base
    .input(
      z.object({
        organizationSlug: z.string().min(1),
        templateSlug: z.string().min(1),
      })
    )
    .output(CommunityTemplateV1.nullable())
    .handler(async ({ input, context }): Promise<CommunityTemplateV1 | null> => {
      const row = await context.core.templates.getCommunityTemplateCatalog(input)
      return row ? toCommunityTemplate(row) : null
    }),

  resolve: base
    .input(z.object({ address: z.string().min(1).max(202) }))
    .output(
      z
        .object({
          slug: z.string(),
          owner: z.string(),
          repo: z.string(),
          sourceCommit: z.string().regex(/^[a-f0-9]{40}$/),
          community: z.literal(true),
        })
        .nullable()
    )
    .handler(async ({ input, context }) => {
      const match =
        /^@([a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?)\/([a-z0-9](?:[a-z0-9-]{0,98}[a-z0-9])?)$/.exec(
          input.address
        )
      const organizationSlug = match?.[1]
      const templateSlug = match?.[2]
      if (!organizationSlug || !templateSlug) return null

      const publication = await context.core.templates.resolveCommunityTemplateCatalog({
        organizationSlug,
        templateSlug,
      })

      if (!publication) return null
      return {
        slug: input.address,
        ...publication,
        community: true as const,
      }
    }),
}

export const templatesRouter = {
  list,
  detail,
  resolve,
  community,
}
