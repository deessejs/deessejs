import { ORPCError } from "@orpc/server"
import { and, asc, desc, eq, max } from "drizzle-orm"
import { z } from "zod"
import {
  db,
  designSystemDrafts,
  designSystemItems,
  designSystemPublicationEvents,
  designSystemVersions,
  user,
} from "@workspace/database"
import {
  DesignSystemDraftInputV1,
  DesignSystemMetadataV1,
  DesignSystemPublishInputV1,
  DesignSystemRegistryItemV1,
  DesignSystemRollbackInputV1,
  DesignSystemVersionActionInputV1,
} from "@workspace/contracts/v1"
import { parseDesignSystemDraft, designSystemContentDigest } from "../../core/design-system/manifest.js"
import { adminProcedure } from "../admin-middleware.js"
import { CATALOGUE } from "@workspace/content/registry"

const conflict = (message: string) => new ORPCError("CONFLICT", { message })
const idInput = z.object({ itemId: z.string().uuid() }).strict()
const saveInput = z.object({
  itemId: z.string().uuid(),
  expectedRevision: z.number().int().positive(),
  metadata: DesignSystemDraftInputV1.shape.metadata,
  registryItem: DesignSystemDraftInputV1.shape.registryItem,
}).strict()

export const list = adminProcedure.handler(async () => {
  const rows = await db
    .select({ item: designSystemItems, draft: designSystemDrafts })
    .from(designSystemItems)
    .leftJoin(designSystemDrafts, eq(designSystemDrafts.itemId, designSystemItems.id))
    .orderBy(asc(designSystemItems.kind), asc(designSystemItems.slug))
  return {
    items: rows.map(({ item, draft }) => ({
      id: item.id,
      kind: item.kind,
      slug: item.slug,
      currentVersion: item.currentVersion,
      draftRevision: draft?.revision ?? null,
      contentDigest: draft?.contentDigest ?? null,
      metadata: draft ? DesignSystemMetadataV1.parse(JSON.parse(draft.metadata)) : null,
    })),
  }
})

export const get = adminProcedure
  .input(idInput)
  .handler(async ({ input }) => {
    const [row] = await db
      .select({ item: designSystemItems, draft: designSystemDrafts })
      .from(designSystemItems)
      .leftJoin(designSystemDrafts, eq(designSystemDrafts.itemId, designSystemItems.id))
      .where(eq(designSystemItems.id, input.itemId))
      .limit(1)
    if (!row) throw new ORPCError("NOT_FOUND")
    const versions = await db
      .select()
      .from(designSystemVersions)
      .where(eq(designSystemVersions.itemId, row.item.id))
      .orderBy(desc(designSystemVersions.version))
    const events = await db
      .select()
      .from(designSystemPublicationEvents)
      .where(eq(designSystemPublicationEvents.itemId, row.item.id))
      .orderBy(desc(designSystemPublicationEvents.occurredAt))
    return {
      item: {
        id: row.item.id,
        kind: row.item.kind,
        slug: row.item.slug,
        currentVersion: row.item.currentVersion,
        createdBy: row.item.createdBy,
        createdAt: row.item.createdAt.toISOString(),
        updatedAt: row.item.updatedAt.toISOString(),
      },
      draft: row.draft
        ? {
            ...row.draft,
            metadata: DesignSystemMetadataV1.parse(JSON.parse(row.draft.metadata)),
            registryItem: DesignSystemRegistryItemV1.parse(JSON.parse(row.draft.registryItem)),
            updatedAt: row.draft.updatedAt.toISOString(),
          }
        : null,
      versions: versions.map((version) => ({
        ...version,
        metadata: DesignSystemMetadataV1.parse(JSON.parse(version.metadata)),
        registryItem: DesignSystemRegistryItemV1.parse(JSON.parse(version.registryItem)),
        publishedAt: version.publishedAt.toISOString(),
      })),
      events: events.map((event) => ({ ...event, occurredAt: event.occurredAt.toISOString() })),
    }
  })

export const create = adminProcedure
  .input(DesignSystemDraftInputV1)
  .handler(async ({ context, input }) => {
    let parsed: ReturnType<typeof parseDesignSystemDraft>
    try {
      parsed = parseDesignSystemDraft(input)
    } catch (error) {
      throw new ORPCError("BAD_REQUEST", { message: error instanceof Error ? error.message : "Invalid registry item." })
    }
    const digest = designSystemContentDigest(parsed)
    if (CATALOGUE.items.some((item) => item.name === parsed.slug)) {
      throw conflict("This slug is already used by the static registry catalogue.")
    }
    try {
      return await db.transaction(async (tx) => {
        const [actor] = await tx.select({ id: user.id }).from(user).where(and(eq(user.id, context.user.id), eq(user.role, "admin"))).limit(1)
        if (!actor) throw new ORPCError("FORBIDDEN")
        const [item] = await tx.insert(designSystemItems).values({
          kind: parsed.kind,
          slug: parsed.slug,
          createdBy: context.user.id,
        }).returning()
        if (!item) throw new Error("Design-system item insert returned no row.")
        await tx.insert(designSystemDrafts).values({
          itemId: item.id,
          revision: 1,
          metadata: JSON.stringify(parsed.metadata),
          registryItem: JSON.stringify(parsed.registryItem),
          contentDigest: digest,
          updatedBy: context.user.id,
        })
        return { id: item.id, kind: item.kind, slug: item.slug, revision: 1, contentDigest: digest }
      })
    } catch (error) {
      if (isUniqueViolation(error)) throw conflict("An item with this kind and slug already exists.")
      throw error
    }
  })

export const save = adminProcedure
  .input(saveInput)
  .handler(async ({ context, input }) => {
    const [item] = await db.select().from(designSystemItems).where(eq(designSystemItems.id, input.itemId)).limit(1)
    if (!item) throw new ORPCError("NOT_FOUND")
    let parsed: ReturnType<typeof parseDesignSystemDraft>
    try {
      parsed = parseDesignSystemDraft({ kind: item.kind, slug: item.slug, metadata: input.metadata, registryItem: input.registryItem })
    } catch (error) {
      throw new ORPCError("BAD_REQUEST", { message: error instanceof Error ? error.message : "Invalid registry item." })
    }
    const digest = designSystemContentDigest(parsed)
    return db.transaction(async (tx) => {
      const [actor] = await tx.select({ id: user.id }).from(user).where(and(eq(user.id, context.user.id), eq(user.role, "admin"))).limit(1)
      if (!actor) throw new ORPCError("FORBIDDEN")
      const [saved] = await tx.update(designSystemDrafts).set({
        revision: input.expectedRevision + 1,
        metadata: JSON.stringify(parsed.metadata),
        registryItem: JSON.stringify(parsed.registryItem),
        contentDigest: digest,
        updatedBy: context.user.id,
        updatedAt: new Date(),
      }).where(and(
        eq(designSystemDrafts.itemId, input.itemId),
        eq(designSystemDrafts.revision, input.expectedRevision),
      )).returning({ revision: designSystemDrafts.revision })
      if (!saved) throw conflict("The draft revision changed. Reload before saving.")
      return { itemId: input.itemId, revision: saved.revision, contentDigest: digest }
    })
  })

export const publish = adminProcedure
  .input(DesignSystemPublishInputV1)
  .handler(async ({ context, input }) => db.transaction(async (tx) => {
    const [actor] = await tx.select({ id: user.id }).from(user).where(and(eq(user.id, context.user.id), eq(user.role, "admin"))).limit(1)
    if (!actor) throw new ORPCError("FORBIDDEN")
    const [item] = await tx.select().from(designSystemItems).where(eq(designSystemItems.id, input.itemId)).for("update").limit(1)
    if (!item) throw new ORPCError("NOT_FOUND")
    if (item.currentVersion !== input.expectedCurrentVersion) throw conflict("The published version changed. Reload before publishing.")
    const [draft] = await tx.select().from(designSystemDrafts).where(eq(designSystemDrafts.itemId, item.id)).limit(1)
    if (!draft || draft.revision !== input.expectedRevision || draft.contentDigest !== input.contentDigest) {
      throw conflict("The draft changed. Validate and publish the current revision.")
    }
    const [maximum] = await tx.select({ version: max(designSystemVersions.version) }).from(designSystemVersions).where(eq(designSystemVersions.itemId, item.id))
    const version = (maximum?.version ?? 0) + 1
    const publishedAt = new Date()
    await tx.insert(designSystemVersions).values({
      itemId: item.id,
      version,
      metadata: draft.metadata,
      registryItem: draft.registryItem,
      contentDigest: draft.contentDigest,
      publishedBy: context.user.id,
      publishedAt,
    })
    await tx.update(designSystemItems).set({ currentVersion: version, updatedAt: publishedAt }).where(eq(designSystemItems.id, item.id))
    await tx.insert(designSystemPublicationEvents).values({
      itemId: item.id,
      eventType: "publish",
      fromVersion: item.currentVersion,
      toVersion: version,
      actorId: context.user.id,
    })
    return { itemId: item.id, version, contentDigest: draft.contentDigest, publishedAt: publishedAt.toISOString() }
  }))

export const rollback = adminProcedure
  .input(DesignSystemRollbackInputV1)
  .handler(async ({ context, input }) => db.transaction(async (tx) => {
    const [actor] = await tx.select({ id: user.id }).from(user).where(and(eq(user.id, context.user.id), eq(user.role, "admin"))).limit(1)
    if (!actor) throw new ORPCError("FORBIDDEN")
    const [item] = await tx.select().from(designSystemItems).where(eq(designSystemItems.id, input.itemId)).for("update").limit(1)
    if (!item) throw new ORPCError("NOT_FOUND")
    if (item.currentVersion !== input.expectedCurrentVersion) throw conflict("The published version changed. Reload before rollback.")
    const [target] = await tx.select({ version: designSystemVersions.version }).from(designSystemVersions).where(and(eq(designSystemVersions.itemId, item.id), eq(designSystemVersions.version, input.targetVersion))).limit(1)
    if (!target) throw new ORPCError("NOT_FOUND")
    await tx.update(designSystemItems).set({ currentVersion: target.version, updatedAt: new Date() }).where(eq(designSystemItems.id, item.id))
    await tx.insert(designSystemPublicationEvents).values({ itemId: item.id, eventType: "rollback", fromVersion: item.currentVersion, toVersion: target.version, reason: input.reason, actorId: context.user.id })
    return { itemId: item.id, currentVersion: target.version }
  }))

export const unpublish = adminProcedure
  .input(DesignSystemVersionActionInputV1)
  .handler(async ({ context, input }) => db.transaction(async (tx) => {
    const [actor] = await tx.select({ id: user.id }).from(user).where(and(eq(user.id, context.user.id), eq(user.role, "admin"))).limit(1)
    if (!actor) throw new ORPCError("FORBIDDEN")
    const [item] = await tx.select().from(designSystemItems).where(eq(designSystemItems.id, input.itemId)).for("update").limit(1)
    if (!item) throw new ORPCError("NOT_FOUND")
    if (item.currentVersion !== input.expectedCurrentVersion) throw conflict("The published version changed. Reload before unpublishing.")
    await tx.update(designSystemItems).set({ currentVersion: null, updatedAt: new Date() }).where(eq(designSystemItems.id, item.id))
    await tx.insert(designSystemPublicationEvents).values({ itemId: item.id, eventType: "unpublish", fromVersion: item.currentVersion, toVersion: null, reason: input.reason, actorId: context.user.id })
    return { itemId: item.id, unpublished: true }
  }))

function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error
  for (let depth = 0; depth < 5; depth += 1) {
    if (typeof current !== "object" || current === null) return false
    if ("code" in current && current.code === "23505") return true
    current = "cause" in current ? current.cause : null
  }
  return false
}

export const adminDesignSystemRouter = { list, get, create, save, publish, rollback, unpublish }
