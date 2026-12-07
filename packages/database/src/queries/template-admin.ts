import { and, asc, eq, inArray, max } from "drizzle-orm"
import { db } from "../client.js"
import { templatePublications, templateRepositorySnapshots, templates, user } from "../schema/index.js"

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
    .where(eq(templates.ownerType, "platform"))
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

export async function createPlatformTemplateRow(input: {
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
}): Promise<
  | { kind: "forbidden" }
  | { kind: "conflict" }
  | { kind: "created"; row: { id: string; slug: string; name: string } }
> {
  return db.transaction(async (tx) => {
    const [actor] = await tx
      .select({ role: user.role })
      .from(user)
      .where(and(eq(user.id, input.userId), eq(user.role, "admin")))
      .limit(1)
    if (!actor) return { kind: "forbidden" }
    const [duplicate] = await tx
      .select({ id: templates.id })
      .from(templates)
      .where(and(eq(templates.slug, input.slug), eq(templates.ownerType, "platform")))
      .limit(1)
    if (duplicate) return { kind: "conflict" }
    const [order] = await tx
      .select({ maximum: max(templates.sortOrder) })
      .from(templates)
      .where(eq(templates.ownerType, "platform"))
    const [template] = await tx
      .insert(templates)
      .values({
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
        sortOrder: (order?.maximum ?? -1) + 1,
      })
      .returning({ id: templates.id, slug: templates.slug, name: templates.name })
    if (!template) throw new Error("Template insert returned no row.")
    if (input.snapshot) {
      await tx.insert(templateRepositorySnapshots).values({
        templateId: template.id,
        ...input.snapshot,
        previewImageObjectId: input.previewImageObjectId,
      })
    }
    return { kind: "created", row: template }
  })
}

export async function updatePlatformTemplateRow(input: {
  userId: string
  id: string
  name: string
  descriptionOverride: string | null
  category: string
  labels: string[]
  licenseFallback: string | null
  access: "free" | "paid"
  imageName: string | null
}): Promise<
  | { kind: "forbidden" }
  | { kind: "not-found" }
  | { kind: "updated"; row: { id: string; slug: string; name: string } }
> {
  return db.transaction(async (tx) => {
    const [actor] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, input.userId), eq(user.role, "admin")))
      .limit(1)
    if (!actor) return { kind: "forbidden" }
    const [template] = await tx
      .update(templates)
      .set({
        name: input.name,
        descriptionOverride: input.descriptionOverride,
        category: input.category,
        labels: input.labels,
        licenseFallback: input.licenseFallback,
        access: input.access,
        imageName: input.imageName,
      })
      .where(and(eq(templates.id, input.id), eq(templates.ownerType, "platform")))
      .returning({ id: templates.id, slug: templates.slug, name: templates.name })
    return template ? { kind: "updated", row: template } : { kind: "not-found" }
  })
}
