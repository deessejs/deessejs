import {
  createPlatformTemplateRow,
  findPlatformTemplateBySlug,
  listAdminPlatformTemplateRows,
  updatePlatformTemplateRow,
} from "@workspace/database/queries/template-admin"

export interface AdminPlatformTemplateRow {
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
  access: "free" | "paid"
  imageName: string | null
  imageObjectId: string | null
  repositoryName: string | null
  canonicalUrl: string | null
  stars: number | null
  fetchedAt: Date | null
}

export async function listAdminPlatformTemplates(): Promise<{
  rows: AdminPlatformTemplateRow[]
  publicationIds: string[]
}> {
  return listAdminPlatformTemplateRows()
}

export async function platformTemplateSlugExists(slug: string): Promise<boolean> {
  return (await findPlatformTemplateBySlug(slug)) !== null
}

export async function createAdminPlatformTemplate(input: {
  userId: string
  slug: string
  name: string
  descriptionOverride: string | null
  owner: string | null
  repo: string | null
  sourceType: "github" | "managed"
  category: string
  labels: string[]
  licenseFallback: string | null
  access: "free" | "paid"
  imageName: string | null
  previewImageObjectId: string | null
  snapshot: {
    repositoryName: string
    repositoryDescription: string | null
    canonicalUrl: string
    license: string | null
    topics: string[]
    readme: string | null
    repositoryUpdatedAt: Date | null
    stars: number
    fetchedAt: Date
  } | null
}) {
  return createPlatformTemplateRow(input)
}

export async function updateAdminPlatformTemplate(input: {
  userId: string
  id: string
  name: string
  descriptionOverride: string | null
  category: string
  labels: string[]
  licenseFallback: string | null
  access: "free" | "paid"
  imageName: string | null
}) {
  return updatePlatformTemplateRow(input)
}
