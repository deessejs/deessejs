/**
 * @testClass integration
 * @database postgres
 */
import { randomUUID } from "node:crypto"
import { readFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { call } from "@orpc/server"
import { eq } from "drizzle-orm"
import postgres from "postgres"
import { db, designSystemDrafts, designSystemItems, designSystemPublicationEvents, designSystemVersions, user } from "@workspace/database"
import { DesignSystemRegistryItemV1 } from "@workspace/contracts/v1"
import { serverEnv } from "@workspace/env/server"
import { afterEach, describe, expect, inject, it } from "vitest"
import { API_BASE_PATH } from "../../../src/constants/base-path.js"
import { api } from "../../../src/index.js"
import { appRouter } from "../../../src/orpc/index.js"

const POSTGRES_READY = inject("postgres:ready") === true
const fixturePath = resolve(dirname(fileURLToPath(import.meta.url)), "../../fixtures/design-system/notice-card.registry-item.json")

describe("global Components and Sections publication", () => {
  if (!POSTGRES_READY) {
    it.skip("requires Postgres", () => {})
  } else {
    const cleanup: Array<{ userId: string; itemId?: string }> = []
    afterEach(async () => {
      for (const entry of cleanup.splice(0)) {
        const { itemId } = entry
        if (itemId) {
          await db.delete(designSystemPublicationEvents).where(eq(designSystemPublicationEvents.itemId, itemId))
          await db.delete(designSystemVersions).where(eq(designSystemVersions.itemId, itemId))
          await db.delete(designSystemDrafts).where(eq(designSystemDrafts.itemId, itemId))
          await db.delete(designSystemItems).where(eq(designSystemItems.id, itemId))
        }
        await db.delete(user).where(eq(user.id, entry.userId))
      }
    })

    it("keeps drafts private and serves immutable published versions through the registry", async () => {
      const suffix = randomUUID().slice(0, 8)
      const userId = `design-admin-${randomUUID()}`
      const slug = `notice-card-${suffix}`
      const fixture = DesignSystemRegistryItemV1.parse(JSON.parse(await readFile(fixturePath, "utf8")))
      const registryItem = {
        ...fixture,
        name: slug,
        files: fixture.files.map((file) => ({ ...file, path: file.path.replace("notice-card", slug) })),
      }
      await db.insert(user).values({ id: userId, name: userId, email: `${userId}@example.test`, emailVerified: true, role: "admin" })
      const cleanupEntry = { userId }
      cleanup.push(cleanupEntry)
      const context = { headers: new Headers(), user: { id: userId, role: "admin" }, session: { activeOrganizationId: null }, requestId: "design-system-test" } as never
      const draftInput = {
        kind: "section" as const,
        slug,
        metadata: { title: "Notice card", description: fixture.description, category: "content", tags: ["notice"], sortOrder: 10 },
        registryItem,
      }
      const created = await call(appRouter.admin.designSystem.create, draftInput, { context })
      cleanupEntry.itemId = created.id

      expect((await api.request(`${API_BASE_PATH}/r/sections/${slug}.json`)).status).toBe(404)
      expect((await api.request(`${API_BASE_PATH}/r/registry.json`).then((response) => response.json())).items.map((item: { name: string }) => item.name)).not.toContain(slug)
      expect((await api.request(`${API_BASE_PATH}/r/versions/sections/${slug}/1.json`)).status).toBe(404)

      const publishedV1 = await call(appRouter.admin.designSystem.publish, {
        itemId: created.id,
        expectedRevision: created.revision,
        expectedCurrentVersion: null,
        contentDigest: created.contentDigest,
      }, { context })
      expect(publishedV1.version).toBe(1)
      expect((await api.request(`${API_BASE_PATH}/r/sections/${slug}.json`).then((response) => response.json())).files).toHaveLength(2)

      const edited = await call(appRouter.admin.designSystem.save, {
        itemId: created.id,
        expectedRevision: created.revision,
        metadata: { ...draftInput.metadata, description: "Changed draft." },
        registryItem: { ...registryItem, description: "Changed draft." },
      }, { context })
      expect(edited.revision).toBe(2)
      expect((await api.request(`${API_BASE_PATH}/r/sections/${slug}.json`).then((response) => response.json())).description).toBe(draftInput.metadata.description)

      const publishedV2 = await call(appRouter.admin.designSystem.publish, {
        itemId: created.id,
        expectedRevision: edited.revision,
        expectedCurrentVersion: publishedV1.version,
        contentDigest: edited.contentDigest,
      }, { context })
      expect(publishedV2.version).toBe(2)
      expect((await api.request(`${API_BASE_PATH}/r/versions/sections/${slug}/1.json`).then((response) => response.json())).description).toBe(draftInput.metadata.description)

      await call(appRouter.admin.designSystem.rollback, {
        itemId: created.id,
        expectedCurrentVersion: publishedV2.version,
        targetVersion: publishedV1.version,
        reason: "Synthetic rollback fixture.",
      }, { context })
      expect((await api.request(`${API_BASE_PATH}/r/sections/${slug}.json`).then((response) => response.json())).description).toBe(draftInput.metadata.description)

      await call(appRouter.admin.designSystem.unpublish, {
        itemId: created.id,
        expectedCurrentVersion: publishedV1.version,
        reason: "Synthetic unpublish fixture.",
      }, { context })
      expect((await api.request(`${API_BASE_PATH}/r/sections/${slug}.json`)).status).toBe(404)
      expect((await api.request(`${API_BASE_PATH}/r/versions/sections/${slug}/2.json`)).status).toBe(200)
    })

    it("waits for a concurrent draft save before deciding whether the expected revision can publish", async () => {
      const suffix = randomUUID().slice(0, 8)
      const userId = `design-admin-${randomUUID()}`
      const slug = `notice-card-race-${suffix}`
      const fixture = DesignSystemRegistryItemV1.parse(JSON.parse(await readFile(fixturePath, "utf8")))
      const registryItem = {
        ...fixture,
        name: slug,
        files: fixture.files.map((file) => ({ ...file, path: file.path.replace("notice-card", slug) })),
      }
      await db.insert(user).values({ id: userId, name: userId, email: `${userId}@example.test`, emailVerified: true, role: "admin" })
      const cleanupEntry = { userId }
      cleanup.push(cleanupEntry)
      const context = { headers: new Headers(), user: { id: userId, role: "admin" }, session: { activeOrganizationId: null }, requestId: "design-system-race-test" } as never
      const created = await call(appRouter.admin.designSystem.create, {
        kind: "section",
        slug,
        metadata: { title: fixture.title, description: fixture.description, category: "content", tags: ["notice"], sortOrder: 11 },
        registryItem,
      }, { context })
      cleanupEntry.itemId = created.id

      const pool = postgres(serverEnv.DATABASE_URL, { prepare: false, max: 3 })
      let publication: Promise<{ ok: boolean; error?: unknown }> | undefined
      try {
        await pool.begin(async (tx) => {
          await tx`SELECT item_id FROM design_system_drafts WHERE item_id = ${created.id} FOR UPDATE`
          publication = call(appRouter.admin.designSystem.publish, {
            itemId: created.id,
            expectedRevision: created.revision,
            expectedCurrentVersion: null,
            contentDigest: created.contentDigest,
          }, { context }).then(
            () => ({ ok: true }),
            (error: unknown) => ({ ok: false, error }),
          )
          await waitForBlockedDraftPublish(pool)
          await tx`UPDATE design_system_drafts SET revision = revision + 1, content_digest = ${"f".repeat(64)}, updated_at = ${new Date()} WHERE item_id = ${created.id}`
        })
        const publishResult = await publication
        expect(publishResult?.ok).toBe(false)
        expect(publishResult?.error).toMatchObject({ code: "CONFLICT" })
        expect(await db.select().from(designSystemVersions).where(eq(designSystemVersions.itemId, created.id))).toHaveLength(0)
        const [item] = await db.select().from(designSystemItems).where(eq(designSystemItems.id, created.id))
        expect(item?.currentVersion).toBeNull()
      } finally {
        await pool.end()
      }
    })

    it("rejects a stale session admin role when the database role is not admin", async () => {
      const userId = `design-member-${randomUUID()}`
      await db.insert(user).values({ id: userId, name: userId, email: `${userId}@example.test`, emailVerified: true, role: "user" })
      cleanup.push({ userId })
      const context = { headers: new Headers(), user: { id: userId, role: "admin" }, session: { activeOrganizationId: null }, requestId: "design-system-test" } as never
      await expect(call(appRouter.admin.designSystem.list, undefined, { context })).rejects.toMatchObject({ code: "FORBIDDEN" })
    })
  }
})

async function waitForBlockedDraftPublish(pool: ReturnType<typeof postgres>): Promise<void> {
  const deadline = Date.now() + 15_000
  while (Date.now() < deadline) {
    const rows = await pool`
      SELECT count(*)::int AS waiting
      FROM pg_stat_activity
      WHERE wait_event_type = 'Lock'
        AND query ILIKE '%from "design_system_drafts"%'
    `
    if ((rows[0]?.waiting ?? 0) > 0) return
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  throw new Error("Publishing did not wait for the in-flight draft save lock.")
}
