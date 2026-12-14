import { and, asc, eq, inArray, isNull, max } from "drizzle-orm"

import { db } from "../../client.js"

import { templatePublications, templateRepositorySnapshots, templates, user } from "../../schema/index.js"

export async function listAdminPlatformTemplateRows() {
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
    .leftJoin(templateRepositorySnapshots, eq(templates.id, templateRepositorySnapshots.templateId))
    .where(and(eq(templates.ownerType, "platform"), isNull(templates.archivedAt)))
    .orderBy(asc(templates.sortOrder), asc(templates.slug))
  const publicationRows = rows.length > 0
    ? await db.select({ templateId: templatePublications.templateId }).from(templatePublications).where(inArray(templatePublications.templateId, rows.map((row) => row.id)))
    : []
  return { rows, publicationIds: publicationRows.map((row) => row.templateId) }
}

export async function findPlatformTemplateBySlug(slug: string) {
  const [row] = await db
    .select({ id: templates.id })
    .from(templates)
    .where(and(eq(templates.slug, slug), eq(templates.ownerType, "platform")))
    .limit(1)
  return row ?? null
}

export type PlatformTemplateCreateInput = {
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
}

export type PlatformTemplateUpdateInput = {
  id: string
  name: string
  descriptionOverride: string | null
  category: string
  labels: string[]
  licenseFallback: string | null
  access: "free" | "paid"
  imageName: string | null
}

export interface PlatformTemplateMutationTransaction {
  findUserRole(userId: string): Promise<string | null>
  nextSortOrder(): Promise<number>
  create(input: PlatformTemplateCreateInput & { sortOrder: number }): Promise<
    | { kind: "conflict" }
    | { kind: "created"; row: { id: string; slug: string; name: string } }
  >
  update(input: PlatformTemplateUpdateInput): Promise<
    | { kind: "not-found" }
    | { kind: "updated"; row: { id: string; slug: string; name: string } }
  >
}

export async function withPlatformTemplateMutation<T>(
  work: (transaction: PlatformTemplateMutationTransaction) => Promise<T> | T
): Promise<T> {
  return db.transaction(async (tx) => work({
    async findUserRole(userId) {
      const [actor] = await tx.select({ role: user.role }).from(user).where(eq(user.id, userId)).limit(1)
      return actor?.role ?? null
    },
    async nextSortOrder() {
      const [order] = await tx.select({ maximum: max(templates.sortOrder) }).from(templates).where(eq(templates.ownerType, "platform"))
      return (order?.maximum ?? -1) + 1
    },
    async create(input) {
      const [duplicate] = await tx.select({ id: templates.id }).from(templates).where(and(eq(templates.slug, input.slug), eq(templates.ownerType, "platform"))).limit(1)
      if (duplicate) return { kind: "conflict" }
      const [template] = await tx.insert(templates).values({
        slug: input.slug,
        ownerType: "platform",
        name: input.name,
        descriptionOverride: input.descriptionOverride,
        owner: input.owner,
        repo: input.repo,
        sourceType: input.sourceType,
        category: input.category,
        labels: input.labels,
        licenseFallback: input.licenseFallback,
        access: input.access,
        imageName: input.imageName,
        sortOrder: input.sortOrder,
      }).returning({ id: templates.id, slug: templates.slug, name: templates.name })
      if (!template) throw new Error("Template insert returned no row.")
      if (input.snapshot) await tx.insert(templateRepositorySnapshots).values({ templateId: template.id, ...input.snapshot, previewImageObjectId: input.previewImageObjectId })
      return { kind: "created", row: template }
    },
    async update(input) {
      const [template] = await tx.update(templates).set({
        name: input.name,
        descriptionOverride: input.descriptionOverride,
        category: input.category,
        labels: input.labels,
        licenseFallback: input.licenseFallback,
        access: input.access,
        imageName: input.imageName,
      }).where(and(eq(templates.id, input.id), eq(templates.ownerType, "platform"), isNull(templates.archivedAt))).returning({ id: templates.id, slug: templates.slug, name: templates.name })
      return template ? { kind: "updated", row: template } : { kind: "not-found" }
    },
  }))
}
