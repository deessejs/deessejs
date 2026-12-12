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
import {
  db,
  designSystemDrafts,
  designSystemItems,
  designSystemPublicationEvents,
  designSystemReviews,
  designSystemImageUploads,
  designSystemVersions,
  storageObjects,
  user,
} from "@workspace/database"
import { DesignSystemRegistryItemV1 } from "@workspace/contracts/v1"
import { createCoreClient } from "@workspace/core/client"
import { serverEnv } from "@workspace/env/server"
import {
  beginDesignSystemImageUploadCompletion,
  claimExpiredDesignSystemImageUploads,
  completeDesignSystemImageUpload,
  markDesignSystemImageStageDeletedByCleanup,
  releaseDesignSystemImageUploadCompletion,
} from "@workspace/database/queries/design-system/items"
import { afterEach, describe, expect, inject, it } from "vitest"
import { API_BASE_PATH } from "../../../src/constants/base-path.js"
import { apiHost as api } from "../../../src/host.js"
import { appRouter } from "../../../src/orpc/index.js"

const POSTGRES_READY = inject("postgres:ready") === true
const fixturePath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../fixtures/design-system/notice-card.registry-item.json"
)

describe("global Components and Sections publication", () => {
  if (!POSTGRES_READY) {
    it.skip("requires Postgres", () => {})
  } else {
    const cleanup: Array<{
      userId: string
      itemId?: string
      imageObjectId?: string
    }> = []
    afterEach(async () => {
      for (const entry of cleanup.splice(0)) {
        const { itemId } = entry
        if (itemId) {
          await db
            .delete(designSystemPublicationEvents)
            .where(eq(designSystemPublicationEvents.itemId, itemId))
          await db
            .delete(designSystemVersions)
            .where(eq(designSystemVersions.itemId, itemId))
          await db
            .delete(designSystemReviews)
            .where(eq(designSystemReviews.itemId, itemId))
          await db
            .delete(designSystemDrafts)
            .where(eq(designSystemDrafts.itemId, itemId))
          await db
            .delete(designSystemItems)
            .where(eq(designSystemItems.id, itemId))
          await db
            .delete(designSystemImageUploads)
            .where(eq(designSystemImageUploads.itemId, itemId))
        }
        if (entry.imageObjectId)
          await db
            .delete(storageObjects)
            .where(eq(storageObjects.id, entry.imageObjectId))
        await db.delete(user).where(eq(user.id, entry.userId))
      }
    })

    it("keeps completion claims safe from cleanup and retries staged deletion", async () => {
      const userId = `design-admin-${randomUUID()}`
      const itemId = randomUUID()
      const imageObjectId = randomUUID()
      const uploadId = randomUUID()
      const now = new Date()
      const expiresAt = new Date(now.getTime() + 5 * 60 * 1000)
      await db.insert(user).values({
        id: userId,
        name: userId,
        email: `${userId}@example.test`,
        emailVerified: true,
        role: "admin",
      })
      cleanup.push({ userId, itemId, imageObjectId })
      await db.insert(designSystemItems).values({
        id: itemId,
        kind: "component",
        slug: `cleanup-${randomUUID().slice(0, 8)}`,
        createdBy: userId,
      })
      await db.insert(storageObjects).values({
        id: imageObjectId,
        objectKey: `design-system/test/${imageObjectId}.webp`,
        state: "pending",
        createdByUserId: userId,
      })
      await db.insert(designSystemImageUploads).values({
        id: uploadId,
        itemId,
        objectId: imageObjectId,
        stagedKey: `design-system/test/staging/${imageObjectId}`,
        createdBy: userId,
        expectedContentType: "image/png",
        expectedByteSize: 1,
        expiresAt,
      })

      const completion = await beginDesignSystemImageUploadCompletion({
        uploadId,
        itemId,
        actorId: userId,
        now,
        retryBefore: new Date(now.getTime() - 60 * 60 * 1000),
      })
      expect(completion.status).toBe("claimed")
      if (completion.status !== "claimed")
        throw new Error("Expected a design system image completion claim")

      const cleanupDuringCompletion =
        await claimExpiredDesignSystemImageUploads({
          now: new Date(expiresAt.getTime() + 1_000),
          retryBefore: new Date(expiresAt.getTime() - 60 * 60 * 1000),
          limit: 10,
        })
      expect(cleanupDuringCompletion).toHaveLength(0)

      await expect(
        completeDesignSystemImageUpload({
          uploadId: completion.upload.id,
          itemId,
          actorId: userId,
          objectId: imageObjectId,
          byteSize: 100,
          verifiedAt: new Date(expiresAt.getTime() - 1),
          claimedAt: completion.claimedAt,
        })
      ).resolves.toEqual({ status: "completed" })

      await releaseDesignSystemImageUploadCompletion({
        uploadId: completion.upload.id,
        claimedAt: completion.claimedAt,
      })

      const completedAt = new Date(expiresAt.getTime() - 1)
      const retryNow = new Date(completedAt.getTime() + 60 * 60 * 1000 + 1)
      const retried = await claimExpiredDesignSystemImageUploads({
        now: retryNow,
        retryBefore: new Date(retryNow.getTime() - 60 * 60 * 1000),
        limit: 10,
      })
      expect(retried).toHaveLength(1)
      const retry = retried[0]
      expect(retry).toBeDefined()
      if (!retry) throw new Error("Expected the expired image upload retry")
      expect(retry.claimedAt).toEqual(retryNow)
      expect(retry.cleanupType).toBe("staged")
      await expect(
        markDesignSystemImageStageDeletedByCleanup({
          id: retry.id,
          claimedAt: retry.claimedAt,
          deletedAt: retryNow,
        })
      ).resolves.toBe(true)
    })

    it("keeps drafts private and serves immutable published versions through the registry", async () => {
      const suffix = randomUUID().slice(0, 8)
      const userId = `design-admin-${randomUUID()}`
      const slug = `notice-card-${suffix}`
      const fixture = DesignSystemRegistryItemV1.parse(
        JSON.parse(await readFile(fixturePath, "utf8"))
      )
      const registryItem = {
        ...fixture,
        name: slug,
        files: fixture.files.map((file) => ({
          ...file,
          path: file.path.replace("notice-card", slug),
        })),
      }
      await db.insert(user).values({
        id: userId,
        name: userId,
        email: `${userId}@example.test`,
        emailVerified: true,
        role: "admin",
      })
      const cleanupEntry = { userId }
      cleanup.push(cleanupEntry)
      const context = {
        headers: new Headers(),
        user: { id: userId, role: "admin" },
        session: { activeOrganizationId: null },
        requestId: "design-system-test",
        core: createCoreClient(),
      } as never
      const draftInput = {
        kind: "section" as const,
        slug,
        metadata: {
          title: "Notice card",
          description: fixture.description,
          category: "content",
          tags: ["notice"],
          sortOrder: 10,
        },
        registryItem,
      }
      const created = await call(
        appRouter.admin.designSystem.create,
        draftInput,
        { context }
      )
      cleanupEntry.itemId = created.id

      const previewImageObjectId = await insertCompletedPreviewImage(
        userId,
        created.id
      )
      cleanupEntry.imageObjectId = previewImageObjectId
      const savedWithPreview = await call(
        appRouter.admin.designSystem.save,
        {
          itemId: created.id,
          expectedRevision: created.revision,
          metadata: draftInput.metadata,
          registryItem,
          previewImageObjectId,
        },
        { context }
      )

      const reviewed = await call(
        appRouter.admin.designSystem.validate,
        {
          itemId: created.id,
          expectedRevision: savedWithPreview.revision,
        },
        { context }
      )
      expect(reviewed.contentDigest).toBe(savedWithPreview.contentDigest)
      await call(
        appRouter.admin.designSystem.review,
        {
          itemId: created.id,
          expectedRevision: reviewed.revision,
          contentDigest: reviewed.contentDigest,
          decision: "approved",
          comment: "Verified test fixture.",
        },
        { context }
      )
      await expect(
        call(
          appRouter.admin.designSystem.validate,
          {
            itemId: created.id,
            expectedRevision: savedWithPreview.revision + 1,
          },
          { context }
        )
      ).rejects.toMatchObject({ code: "CONFLICT" })

      expect(
        (await api.request(`${API_BASE_PATH}/r/sections/${slug}.json`)).status
      ).toBe(404)
      expect(
        (
          await api
            .request(`${API_BASE_PATH}/r/registry.json`)
            .then((response) => response.json())
        ).items.map((item: { name: string }) => item.name)
      ).not.toContain(slug)
      expect(
        (
          await api.request(
            `${API_BASE_PATH}/r/versions/sections/${slug}/1.json`
          )
        ).status
      ).toBe(404)
      expect(
        (
          await api.request(
            `${API_BASE_PATH}/r/versions/sections/${slug}/1/preview.webp`
          )
        ).status
      ).toBe(404)
      const publicCatalogue = await api.request(
        `${API_BASE_PATH}/r/design-system.json`
      )
      expect(publicCatalogue.headers.get("cache-control")).toBe("no-store")
      expect(
        (await publicCatalogue.json()).items.map(
          (item: { name: string }) => item.name
        )
      ).not.toContain(slug)
      await expect(
        call(
          appRouter.admin.designSystem.publish,
          {
            itemId: created.id,
            expectedRevision: savedWithPreview.revision,
            expectedCurrentVersion: null,
            contentDigest: "f".repeat(64),
          },
          { context }
        )
      ).rejects.toMatchObject({ code: "CONFLICT" })

      const publishedV1 = await call(
        appRouter.admin.designSystem.publish,
        {
          itemId: created.id,
          expectedRevision: savedWithPreview.revision,
          expectedCurrentVersion: null,
          contentDigest: savedWithPreview.contentDigest,
        },
        { context }
      )
      expect(publishedV1.version).toBe(1)
      expect(
        (
          await api
            .request(`${API_BASE_PATH}/r/sections/${slug}.json`)
            .then((response) => response.json())
        ).files
      ).toHaveLength(2)

      const edited = await call(
        appRouter.admin.designSystem.save,
        {
          itemId: created.id,
          expectedRevision: savedWithPreview.revision,
          metadata: { ...draftInput.metadata, description: "Changed draft." },
          registryItem: { ...registryItem, description: "Changed draft." },
          previewImageObjectId,
        },
        { context }
      )
      expect(edited.revision).toBe(3)
      await expect(
        call(
          appRouter.admin.designSystem.publish,
          {
            itemId: created.id,
            expectedRevision: edited.revision,
            expectedCurrentVersion: publishedV1.version,
            contentDigest: edited.contentDigest,
          },
          { context }
        )
      ).rejects.toMatchObject({ code: "CONFLICT" })
      expect(
        (
          await api
            .request(`${API_BASE_PATH}/r/sections/${slug}.json`)
            .then((response) => response.json())
        ).description
      ).toBe(draftInput.metadata.description)

      await call(
        appRouter.admin.designSystem.review,
        {
          itemId: created.id,
          expectedRevision: edited.revision,
          contentDigest: edited.contentDigest,
          decision: "approved",
          comment: "Verified updated fixture.",
        },
        { context }
      )

      const publishedV2 = await call(
        appRouter.admin.designSystem.publish,
        {
          itemId: created.id,
          expectedRevision: edited.revision,
          expectedCurrentVersion: publishedV1.version,
          contentDigest: edited.contentDigest,
        },
        { context }
      )
      expect(publishedV2.version).toBe(2)
      expect(
        (
          await api
            .request(`${API_BASE_PATH}/r/versions/sections/${slug}/1.json`)
            .then((response) => response.json())
        ).description
      ).toBe(draftInput.metadata.description)

      await call(
        appRouter.admin.designSystem.rollback,
        {
          itemId: created.id,
          expectedCurrentVersion: publishedV2.version,
          targetVersion: publishedV1.version,
          reason: "Synthetic rollback fixture.",
        },
        { context }
      )
      expect(
        (
          await api
            .request(`${API_BASE_PATH}/r/sections/${slug}.json`)
            .then((response) => response.json())
        ).description
      ).toBe(draftInput.metadata.description)

      await call(
        appRouter.admin.designSystem.unpublish,
        {
          itemId: created.id,
          expectedCurrentVersion: publishedV1.version,
          reason: "Synthetic unpublish fixture.",
        },
        { context }
      )
      expect(
        (await api.request(`${API_BASE_PATH}/r/sections/${slug}.json`)).status
      ).toBe(404)
      expect(
        (
          await api.request(
            `${API_BASE_PATH}/r/versions/sections/${slug}/2.json`
          )
        ).status
      ).toBe(200)
    })

    it("waits for a concurrent draft save before deciding whether the expected revision can publish", async () => {
      const suffix = randomUUID().slice(0, 8)
      const userId = `design-admin-${randomUUID()}`
      const slug = `notice-card-race-${suffix}`
      const fixture = DesignSystemRegistryItemV1.parse(
        JSON.parse(await readFile(fixturePath, "utf8"))
      )
      const registryItem = {
        ...fixture,
        name: slug,
        files: fixture.files.map((file) => ({
          ...file,
          path: file.path.replace("notice-card", slug),
        })),
      }
      await db.insert(user).values({
        id: userId,
        name: userId,
        email: `${userId}@example.test`,
        emailVerified: true,
        role: "admin",
      })
      const cleanupEntry = { userId }
      cleanup.push(cleanupEntry)
      const context = {
        headers: new Headers(),
        user: { id: userId, role: "admin" },
        session: { activeOrganizationId: null },
        requestId: "design-system-race-test",
        core: createCoreClient(),
      } as never
      const created = await call(
        appRouter.admin.designSystem.create,
        {
          kind: "section",
          slug,
          metadata: {
            title: fixture.title,
            description: fixture.description,
            category: "content",
            tags: ["notice"],
            sortOrder: 11,
          },
          registryItem,
        },
        { context }
      )
      cleanupEntry.itemId = created.id

      const previewImageObjectId = await insertCompletedPreviewImage(
        userId,
        created.id
      )
      cleanupEntry.imageObjectId = previewImageObjectId
      const saved = await call(
        appRouter.admin.designSystem.save,
        {
          itemId: created.id,
          expectedRevision: created.revision,
          metadata: {
            title: fixture.title,
            description: fixture.description,
            category: "content",
            tags: ["notice"],
            sortOrder: 11,
          },
          registryItem,
          previewImageObjectId,
        },
        { context }
      )
      await call(
        appRouter.admin.designSystem.review,
        {
          itemId: created.id,
          expectedRevision: saved.revision,
          contentDigest: saved.contentDigest,
          decision: "approved",
          comment: "Concurrency fixture approval.",
        },
        { context }
      )

      const pool = postgres(serverEnv.DATABASE_URL, { prepare: false, max: 3 })
      let publication: Promise<{ ok: boolean; error?: unknown }> | undefined
      try {
        await pool.begin(async (tx) => {
          await tx`SELECT item_id FROM design_system_drafts WHERE item_id = ${created.id} FOR UPDATE`
          publication = call(
            appRouter.admin.designSystem.publish,
            {
              itemId: created.id,
              expectedRevision: saved.revision,
              expectedCurrentVersion: null,
              contentDigest: saved.contentDigest,
            },
            { context }
          ).then(
            () => ({ ok: true }),
            (error: unknown) => ({ ok: false, error })
          )
          await waitForBlockedDraftPublish(pool)
          await tx`UPDATE design_system_drafts SET revision = revision + 1, content_digest = ${"f".repeat(64)}, updated_at = ${new Date()} WHERE item_id = ${created.id}`
        })
        const publishResult = await publication
        expect(publishResult?.ok).toBe(false)
        expect(publishResult?.error).toMatchObject({ code: "CONFLICT" })
        expect(
          await db
            .select()
            .from(designSystemVersions)
            .where(eq(designSystemVersions.itemId, created.id))
        ).toHaveLength(0)
        const [item] = await db
          .select()
          .from(designSystemItems)
          .where(eq(designSystemItems.id, created.id))
        expect(item?.currentVersion).toBeNull()
      } finally {
        await pool.end()
      }
    })

    it("rejects a stale session admin role when the database role is not admin", async () => {
      const userId = `design-member-${randomUUID()}`
      await db.insert(user).values({
        id: userId,
        name: userId,
        email: `${userId}@example.test`,
        emailVerified: true,
        role: "user",
      })
      cleanup.push({ userId })
      const context = {
        headers: new Headers(),
        user: { id: userId, role: "admin" },
        session: { activeOrganizationId: null },
        requestId: "design-system-test",
        core: createCoreClient(),
      } as never
      await expect(
        call(appRouter.admin.designSystem.list, undefined, { context })
      ).rejects.toMatchObject({ code: "FORBIDDEN" })
    })
  }
})

async function waitForBlockedDraftPublish(
  pool: ReturnType<typeof postgres>
): Promise<void> {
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

async function insertCompletedPreviewImage(
  userId: string,
  itemId: string
): Promise<string> {
  const imageObjectId = randomUUID()
  const now = new Date()
  await db.insert(storageObjects).values({
    id: imageObjectId,
    objectKey: `design-system/test/${imageObjectId}.webp`,
    state: "ready",
    contentType: "image/webp",
    byteSize: 1,
    createdByUserId: userId,
    verifiedAt: now,
  })
  await db.insert(designSystemImageUploads).values({
    itemId,
    objectId: imageObjectId,
    stagedKey: `design-system/test/staging/${imageObjectId}`,
    createdBy: userId,
    expectedContentType: "image/png",
    expectedByteSize: 1,
    expiresAt: new Date(now.getTime() + 60_000),
    completedAt: now,
  })
  return imageObjectId
}
