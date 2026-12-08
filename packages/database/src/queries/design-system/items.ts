import { and, asc, desc, eq, isNotNull, max, sql } from "drizzle-orm"

import { db } from "../../client.js"

import { designSystemDrafts, designSystemItems, designSystemPublicationEvents, designSystemVersions } from "../../schema/design-system.js"

import { user } from "../../schema/auth.js"

export type GlobalAdminPredicate = { actorId: string; requiredRole: "admin" }

export async function isGlobalAdmin(actorId: string): Promise<boolean> {
  const [actor] = await db.select({ id: user.id }).from(user)
    .where(and(eq(user.id, actorId), eq(user.role, "admin"))).limit(1)
  return actor !== undefined
}

export async function listPublishedDesignSystemItems() {
  return db.select({ registryItem: designSystemVersions.registryItem })
    .from(designSystemItems)
    .innerJoin(designSystemVersions, and(
      eq(designSystemVersions.itemId, designSystemItems.id),
      sql`${designSystemVersions.version} = ${designSystemItems.currentVersion}`,
    ))
    .where(isNotNull(designSystemItems.currentVersion))
    .orderBy(asc(designSystemItems.kind), asc(designSystemItems.slug))
}

export async function getPublishedDesignSystemItem(input: {
  kind: "component" | "section"
  slug: string
  version?: number
}) {
  const filters = input.version === undefined
    ? and(
        eq(designSystemItems.kind, input.kind),
        eq(designSystemItems.slug, input.slug),
        isNotNull(designSystemItems.currentVersion),
        sql`${designSystemVersions.version} = ${designSystemItems.currentVersion}`,
      )
    : and(
        eq(designSystemItems.kind, input.kind),
        eq(designSystemItems.slug, input.slug),
        eq(designSystemVersions.version, input.version),
      )
  const [row] = await db.select({ registryItem: designSystemVersions.registryItem })
    .from(designSystemItems)
    .innerJoin(designSystemVersions, eq(designSystemVersions.itemId, designSystemItems.id))
    .where(filters).limit(1)
  return row ?? null
}

export async function listDesignSystemItems() {
  return db.select({ item: designSystemItems, draft: designSystemDrafts })
    .from(designSystemItems)
    .leftJoin(designSystemDrafts, eq(designSystemDrafts.itemId, designSystemItems.id))
    .orderBy(asc(designSystemItems.kind), asc(designSystemItems.slug))
}

export async function getDesignSystemItem(itemId: string) {
  const [row] = await db.select({ item: designSystemItems, draft: designSystemDrafts })
    .from(designSystemItems)
    .leftJoin(designSystemDrafts, eq(designSystemDrafts.itemId, designSystemItems.id))
    .where(eq(designSystemItems.id, itemId)).limit(1)
  if (!row) return null
  const versions = await db.select().from(designSystemVersions)
    .where(eq(designSystemVersions.itemId, row.item.id))
    .orderBy(desc(designSystemVersions.version))
  const events = await db.select().from(designSystemPublicationEvents)
    .where(eq(designSystemPublicationEvents.itemId, row.item.id))
    .orderBy(desc(designSystemPublicationEvents.occurredAt))
  return { ...row, versions, events }
}

export async function getDesignSystemItemIdentity(itemId: string) {
  const [item] = await db.select({ id: designSystemItems.id, kind: designSystemItems.kind, slug: designSystemItems.slug })
    .from(designSystemItems).where(eq(designSystemItems.id, itemId)).limit(1)
  return item ?? null
}

export async function createDesignSystemDraft(input: GlobalAdminPredicate & {
  kind: "component" | "section"
  slug: string
  metadata: string
  registryItem: string
  contentDigest: string
}) {
  try {
    return await db.transaction(async (tx) => {
      const [actor] = await tx.select({ id: user.id }).from(user)
        .where(and(eq(user.id, input.actorId), eq(user.role, input.requiredRole))).for("share").limit(1)
      if (!actor) return { status: "forbidden" as const }
      const [item] = await tx.insert(designSystemItems).values({
        kind: input.kind,
        slug: input.slug,
        createdBy: input.actorId,
      }).returning()
      if (!item) throw new Error("Design-system item insert returned no row.")
      await tx.insert(designSystemDrafts).values({
        itemId: item.id,
        revision: 1,
        metadata: input.metadata,
        registryItem: input.registryItem,
        contentDigest: input.contentDigest,
        updatedBy: input.actorId,
      })
      return { status: "created" as const, item }
    })
  } catch (error) {
    if (isUniqueViolation(error)) return { status: "duplicate" as const }
    throw error
  }
}

export async function saveDesignSystemDraft(input: GlobalAdminPredicate & {
  itemId: string
  expectedRevision: number
  metadata: string
  registryItem: string
  contentDigest: string
}) {
  return db.transaction(async (tx) => {
    const [actor] = await tx.select({ id: user.id }).from(user)
      .where(and(eq(user.id, input.actorId), eq(user.role, input.requiredRole))).for("share").limit(1)
    if (!actor) return { status: "forbidden" as const }
    const [saved] = await tx.update(designSystemDrafts).set({
      revision: input.expectedRevision + 1,
      metadata: input.metadata,
      registryItem: input.registryItem,
      contentDigest: input.contentDigest,
      updatedBy: input.actorId,
      updatedAt: new Date(),
    }).where(and(
      eq(designSystemDrafts.itemId, input.itemId),
      eq(designSystemDrafts.revision, input.expectedRevision),
    )).returning({ revision: designSystemDrafts.revision })
    return saved ? { status: "saved" as const, revision: saved.revision } : { status: "stale" as const }
  })
}

export async function publishDesignSystemDraft(input: GlobalAdminPredicate & {
  itemId: string
  expectedRevision: number
  expectedCurrentVersion: number | null
  contentDigest: string
}) {
  return db.transaction(async (tx) => {
    const [actor] = await tx.select({ id: user.id }).from(user)
      .where(and(eq(user.id, input.actorId), eq(user.role, input.requiredRole))).for("share").limit(1)
    if (!actor) return { status: "forbidden" as const }
    const [item] = await tx.select().from(designSystemItems)
      .where(eq(designSystemItems.id, input.itemId)).for("update").limit(1)
    if (!item) return { status: "not-found" as const }
    if (item.currentVersion !== input.expectedCurrentVersion) return { status: "stale-publication" as const }
    const [draft] = await tx.select().from(designSystemDrafts)
      .where(eq(designSystemDrafts.itemId, item.id)).for("update").limit(1)
    if (!draft || draft.revision !== input.expectedRevision || draft.contentDigest !== input.contentDigest) {
      return { status: "stale-draft" as const }
    }
    const [maximum] = await tx.select({ version: max(designSystemVersions.version) })
      .from(designSystemVersions).where(eq(designSystemVersions.itemId, item.id))
    const version = (maximum?.version ?? 0) + 1
    const publishedAt = new Date()
    await tx.insert(designSystemVersions).values({
      itemId: item.id,
      version,
      metadata: draft.metadata,
      registryItem: draft.registryItem,
      contentDigest: draft.contentDigest,
      publishedBy: input.actorId,
      publishedAt,
    })
    await tx.update(designSystemItems).set({ currentVersion: version, updatedAt: publishedAt })
      .where(eq(designSystemItems.id, item.id))
    await tx.insert(designSystemPublicationEvents).values({
      itemId: item.id, eventType: "publish", fromVersion: item.currentVersion,
      toVersion: version, actorId: input.actorId,
    })
    return { status: "published" as const, itemId: item.id, version, contentDigest: draft.contentDigest, publishedAt }
  })
}

export async function rollbackDesignSystemPublication(input: GlobalAdminPredicate & {
  itemId: string
  expectedCurrentVersion: number
  targetVersion: number
  reason: string
}) {
  return db.transaction(async (tx) => {
    const [actor] = await tx.select({ id: user.id }).from(user)
      .where(and(eq(user.id, input.actorId), eq(user.role, input.requiredRole))).for("share").limit(1)
    if (!actor) return { status: "forbidden" as const }
    const [item] = await tx.select().from(designSystemItems)
      .where(eq(designSystemItems.id, input.itemId)).for("update").limit(1)
    if (!item) return { status: "not-found" as const }
    if (item.currentVersion !== input.expectedCurrentVersion) return { status: "stale-publication" as const }
    const [target] = await tx.select({ version: designSystemVersions.version })
      .from(designSystemVersions)
      .where(and(eq(designSystemVersions.itemId, item.id), eq(designSystemVersions.version, input.targetVersion)))
      .limit(1)
    if (!target) return { status: "version-not-found" as const }
    const updatedAt = new Date()
    await tx.update(designSystemItems).set({ currentVersion: target.version, updatedAt })
      .where(eq(designSystemItems.id, item.id))
    await tx.insert(designSystemPublicationEvents).values({
      itemId: item.id, eventType: "rollback", fromVersion: item.currentVersion,
      toVersion: target.version, reason: input.reason, actorId: input.actorId,
    })
    return { status: "rolled-back" as const, itemId: item.id, currentVersion: target.version }
  })
}

export async function unpublishDesignSystemItem(input: GlobalAdminPredicate & {
  itemId: string
  expectedCurrentVersion: number
  reason: string
}) {
  return db.transaction(async (tx) => {
    const [actor] = await tx.select({ id: user.id }).from(user)
      .where(and(eq(user.id, input.actorId), eq(user.role, input.requiredRole))).for("share").limit(1)
    if (!actor) return { status: "forbidden" as const }
    const [item] = await tx.select().from(designSystemItems)
      .where(eq(designSystemItems.id, input.itemId)).for("update").limit(1)
    if (!item) return { status: "not-found" as const }
    if (item.currentVersion !== input.expectedCurrentVersion) return { status: "stale-publication" as const }
    const updatedAt = new Date()
    await tx.update(designSystemItems).set({ currentVersion: null, updatedAt })
      .where(eq(designSystemItems.id, item.id))
    await tx.insert(designSystemPublicationEvents).values({
      itemId: item.id, eventType: "unpublish", fromVersion: item.currentVersion,
      toVersion: null, reason: input.reason, actorId: input.actorId,
    })
    return { status: "unpublished" as const, itemId: item.id }
  })
}

function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error
  for (let depth = 0; depth < 5; depth += 1) {
    if (typeof current !== "object" || current === null) return false
    if ("code" in current && current.code === "23505") return true
    current = "cause" in current ? current.cause : null
  }
  return false
}
