import { and, asc, eq, isNull } from "drizzle-orm"

import { db } from "../../client.js"

import { templatePublications, templateRepositorySnapshots, templates } from "../../schema/index.js"

export async function listPlatformTemplateCatalogRows() {
  return db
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
      imageName: templates.imageName,
      imageObjectId: templates.imageObjectId,
      previewImageObjectId: templateRepositorySnapshots.previewImageObjectId,
      repositoryDescription: templateRepositorySnapshots.repositoryDescription,
      canonicalUrl: templateRepositorySnapshots.canonicalUrl,
      license: templateRepositorySnapshots.license,
      repositoryUpdatedAt: templateRepositorySnapshots.repositoryUpdatedAt,
      stars: templateRepositorySnapshots.stars,
      access: templates.access,
    })
    .from(templates)
    .leftJoin(
      templateRepositorySnapshots,
      eq(templates.id, templateRepositorySnapshots.templateId)
    )
    .where(and(eq(templates.ownerType, "platform"), isNull(templates.archivedAt)))
    .orderBy(asc(templates.sortOrder), asc(templates.slug))
}

export async function getPlatformTemplateCatalogRow(slug: string) {
  const [row] = await db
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
      imageName: templates.imageName,
      imageObjectId: templates.imageObjectId,
      previewImageObjectId: templateRepositorySnapshots.previewImageObjectId,
      repositoryDescription: templateRepositorySnapshots.repositoryDescription,
      canonicalUrl: templateRepositorySnapshots.canonicalUrl,
      license: templateRepositorySnapshots.license,
      repositoryUpdatedAt: templateRepositorySnapshots.repositoryUpdatedAt,
      stars: templateRepositorySnapshots.stars,
      access: templates.access,
      readme: templateRepositorySnapshots.readme,
    })
    .from(templates)
    .leftJoin(
      templateRepositorySnapshots,
      eq(templates.id, templateRepositorySnapshots.templateId)
    )
    .where(and(eq(templates.slug, slug), eq(templates.ownerType, "platform"), isNull(templates.archivedAt)))
    .limit(1)
  return row ?? null
}

export async function resolvePlatformTemplateCatalogRow(slug: string) {
  const [row] = await db
    .select({
      id: templates.id,
      slug: templates.slug,
      owner: templates.owner,
      repo: templates.repo,
      sourceType: templates.sourceType,
      access: templates.access,
    })
    .from(templates)
    .leftJoin(
      templateRepositorySnapshots,
      eq(templates.id, templateRepositorySnapshots.templateId)
    )
    .where(and(eq(templates.slug, slug), eq(templates.ownerType, "platform"), isNull(templates.archivedAt)))
    .limit(1)
  return row ?? null
}

export async function listCommunityTemplateCatalogRows() {
  return db
    .select({
      organizationSlug: templatePublications.organizationSlug,
      organizationName: templatePublications.organizationName,
      slug: templatePublications.slug,
      name: templatePublications.name,
      description: templatePublications.description,
      owner: templatePublications.owner,
      repo: templatePublications.repo,
      license: templatePublications.license,
      category: templatePublications.category,
      labels: templatePublications.labels,
      imageName: templatePublications.imageName,
      imageObjectId: templatePublications.imageObjectId,
      previewImageObjectId: templatePublications.previewImageObjectId,
      canonicalUrl: templatePublications.canonicalUrl,
      repositoryUpdatedAt: templatePublications.repositoryUpdatedAt,
      stars: templatePublications.stars,
      sourceCommit: templatePublications.sourceCommit,
    })
    .from(templatePublications)
    .innerJoin(templates, eq(templatePublications.templateId, templates.id))
    .where(
      and(
        isNull(templates.archivedAt),
        eq(templatePublications.reviewStatus, "approved"),
        eq(templatePublications.publicationState, "current")
      )
    )
    .orderBy(
      asc(templatePublications.organizationName),
      asc(templatePublications.name),
      asc(templatePublications.slug)
    )
}

export async function getCommunityTemplateCatalogRow(input: {
  organizationSlug: string
  templateSlug: string
}) {
  const [row] = await db
    .select({
      organizationSlug: templatePublications.organizationSlug,
      organizationName: templatePublications.organizationName,
      slug: templatePublications.slug,
      name: templatePublications.name,
      description: templatePublications.description,
      owner: templatePublications.owner,
      repo: templatePublications.repo,
      license: templatePublications.license,
      category: templatePublications.category,
      labels: templatePublications.labels,
      imageName: templatePublications.imageName,
      imageObjectId: templatePublications.imageObjectId,
      previewImageObjectId: templatePublications.previewImageObjectId,
      canonicalUrl: templatePublications.canonicalUrl,
      repositoryUpdatedAt: templatePublications.repositoryUpdatedAt,
      stars: templatePublications.stars,
      sourceCommit: templatePublications.sourceCommit,
      readme: templatePublications.readme,
    })
    .from(templatePublications)
    .innerJoin(templates, eq(templatePublications.templateId, templates.id))
    .where(
      and(
        isNull(templates.archivedAt),
        eq(templatePublications.reviewStatus, "approved"),
        eq(templatePublications.publicationState, "current"),
        eq(templatePublications.organizationSlug, input.organizationSlug),
        eq(templatePublications.slug, input.templateSlug)
      )
    )
    .limit(1)
  return row ?? null
}

export async function resolveCommunityTemplateCatalogRow(input: {
  organizationSlug: string
  templateSlug: string
}) {
  const [row] = await db
    .select({
      owner: templatePublications.owner,
      repo: templatePublications.repo,
      sourceCommit: templatePublications.sourceCommit,
    })
    .from(templatePublications)
    .innerJoin(templates, eq(templatePublications.templateId, templates.id))
    .where(
      and(
        isNull(templates.archivedAt),
        eq(templatePublications.organizationSlug, input.organizationSlug),
        eq(templatePublications.slug, input.templateSlug),
        eq(templatePublications.reviewStatus, "approved"),
        eq(templatePublications.publicationState, "current")
      )
    )
    .limit(1)
  return row ?? null
}
