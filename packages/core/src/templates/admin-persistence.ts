import {
  findPlatformTemplateBySlug,
  listAdminPlatformTemplateRows,
  withPlatformTemplateMutation,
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

export async function persistAdminPlatformTemplate(input: {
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
  return withPlatformTemplateMutation(async (transaction) => {
    const role = await transaction.findUserRole(input.userId)
    if (role !== "admin") return { kind: "forbidden" as const }
    const sortOrder = await transaction.nextSortOrder()
    return transaction.create({ ...input, sortOrder })
  })
}

export async function persistAdminPlatformTemplateUpdate(input: {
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
  return withPlatformTemplateMutation(async (transaction) => {
    const role = await transaction.findUserRole(input.userId)
    if (role !== "admin") return { kind: "forbidden" as const }
    return transaction.update(input)
  })
}
