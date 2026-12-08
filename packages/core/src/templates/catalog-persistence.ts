import {
  getCommunityTemplateCatalogRow,
  getPlatformTemplateCatalogRow,
  listCommunityTemplateCatalogRows,
  listPlatformTemplateCatalogRows,
  resolveCommunityTemplateCatalogRow,
  resolvePlatformTemplateCatalogRow,
} from "@workspace/database/queries/template-catalog"

export interface PlatformTemplateCatalogRow {
  id: string
  slug: string
  name: string
  descriptionOverride: string | null
  owner: string | null
  repo: string | null
  sourceType: "github" | "managed"
  category: string
  labels: string[]
  licenseFallback: string | null
  imageName: string | null
  imageObjectId: string | null
  previewImageObjectId: string | null
  repositoryDescription: string | null
  canonicalUrl: string | null
  license: string | null
  repositoryUpdatedAt: Date | null
  stars: number | null
  access: "free" | "paid"
  readme?: string | null
}

export interface CommunityTemplateCatalogRow {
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
}

export async function listPlatformTemplateCatalog(): Promise<
  PlatformTemplateCatalogRow[]
> {
  return listPlatformTemplateCatalogRows()
}

export async function getPlatformTemplateCatalog(
  slug: string
): Promise<PlatformTemplateCatalogRow | null> {
  return getPlatformTemplateCatalogRow(slug)
}

export async function resolvePlatformTemplateCatalog(slug: string): Promise<{
  id: string
  slug: string
  owner: string | null
  repo: string | null
  sourceType: "github" | "managed"
  access: "free" | "paid"
} | null> {
  return resolvePlatformTemplateCatalogRow(slug)
}

export async function listCommunityTemplateCatalog(): Promise<
  Omit<CommunityTemplateCatalogRow, "readme">[]
> {
  return listCommunityTemplateCatalogRows()
}

export async function getCommunityTemplateCatalog(input: {
  organizationSlug: string
  templateSlug: string
}): Promise<CommunityTemplateCatalogRow | null> {
  return getCommunityTemplateCatalogRow(input)
}

export async function resolveCommunityTemplateCatalog(input: {
  organizationSlug: string
  templateSlug: string
}): Promise<Pick<CommunityTemplateCatalogRow, "owner" | "repo" | "sourceCommit"> | null> {
  return resolveCommunityTemplateCatalogRow(input)
}
