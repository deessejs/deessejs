import { z } from "zod"

/**
 * Organization template management wire contracts used by the authenticated
 * API procedures and the CLI. Ownership and publication are separate fields.
 */
export const OrganizationTemplateV1 = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  owner: z.string().nullable(),
  repo: z.string().nullable(),
  sourceType: z.enum(["github", "managed"]),
  installable: z.boolean(),
  category: z.string(),
  labels: z.array(z.string()),
  license: z.string(),
  canonicalUrl: z.string().url().nullable(),
  repositoryName: z.string().nullable(),
  stars: z.number().int().nonnegative().nullable(),
  fetchedAt: z.string().datetime().nullable(),
  imageUrl: z.string().url().optional(),
  previewImageUrl: z.string().url().nullable().optional(),
  currentlyPublished: z.boolean(),
  publication: z
    .object({
      reviewStatus: z.enum(["pending", "approved", "rejected", "withdrawn"]),
      publicationState: z.enum([
        "unpublished",
        "current",
        "superseded",
        "removed",
      ]),
      submittedAt: z.string().datetime(),
      reviewReason: z.string().nullable(),
    })
    .nullable(),
})
export type OrganizationTemplateV1 = z.infer<typeof OrganizationTemplateV1>

export const OrganizationTemplatesListResponseV1 = z.object({
  templates: z.array(OrganizationTemplateV1),
  pagination: z
    .object({
      page: z.number().int().positive(),
      pageSize: z.number().int().positive(),
      hasMore: z.boolean(),
    })
    .optional(),
})
export type OrganizationTemplatesListResponseV1 = z.infer<
  typeof OrganizationTemplatesListResponseV1
>

export const OrganizationTemplateCategoryV1 = z.enum([
  "saas",
  "ai",
  "landing",
  "desktop",
  "docs",
  "marketing",
  "content",
  "library",
  "ai-agent",
])
export type OrganizationTemplateCategoryV1 = z.infer<
  typeof OrganizationTemplateCategoryV1
>

export const OrganizationTemplateCreateInputV1 = z.object({
  organizationSlug: z.string().min(1),
  slug: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(200),
  sourceType: z.enum(["github", "managed"]).default("github"),
  repositoryUrl: z.string().trim().min(1).max(2048).optional(),
  descriptionOverride: z.string().trim().max(10000).nullable().optional(),
  category: OrganizationTemplateCategoryV1,
  labels: z.array(z.string().trim().min(1).max(64)).max(50),
  licenseFallback: z.string().trim().max(128).nullable().optional(),
})
export type OrganizationTemplateCreateInputV1 = z.infer<
  typeof OrganizationTemplateCreateInputV1
>
