import { beforeEach, describe, expect, it, vi } from "vitest"

const harness = vi.hoisted(() => ({
  tables: {} as Record<string, unknown>,
  rowsByTable: new Map<unknown, unknown[]>(),
  queuesByTable: new Map<unknown, unknown[][]>(),
  limits: [] as number[],
  deleteObject: vi.fn(),
}))

vi.mock("@workspace/database/schema", () => ({
  member: { role: "role", organizationId: "organizationId", userId: "userId" },
  organizationAvatars: { objectId: "objectId", organizationId: "organizationId" },
  storageObjects: { id: "objectId", objectKey: "objectKey", state: "state", cleanupAfter: "cleanupAfter" },
  storageUploads: { id: "uploadId", objectId: "objectId", stagedKey: "stagedKey", state: "state", cleanupAfter: "cleanupAfter" },
  userAvatars: { objectId: "objectId", userId: "userId" },
}))
vi.mock("@workspace/database/queries/avatars/uploads", () => {
  const noop = vi.fn(async () => undefined)
  return {
    deleteAvatarObjectRow: noop,
    deleteAvatarStorageObject: noop,
    findAvatarObjectKey: vi.fn(async (id: string) =>
      (harness.rowsByTable.get(harness.tables.storageObjects) as Array<{ id: string; objectKey: string }> | undefined)?.find((row) => row.id === id) ?? null
    ),
    findAvatarStorageObject: vi.fn(async (id: string) =>
      (harness.rowsByTable.get(harness.tables.storageObjects) as Array<{ id: string; objectKey: string }> | undefined)?.find((row) => row.id === id) ?? null
    ),
    findAvatarUpload: vi.fn(async () => null),
    insertAvatarObject: vi.fn(async () => null),
    insertAvatarUpload: vi.fn(async () => null),
  }
})
vi.mock("@workspace/database/queries/avatars/cleanup", () => {
  const rows = (table: unknown) => {
    const queue = harness.queuesByTable.get(table)
    return queue?.length ? queue.shift() ?? [] : harness.rowsByTable.get(table) ?? []
  }
  const noop = vi.fn(async () => undefined)
  return {
    deleteAvatarUploadRow: noop,
    listExpiredAvatarObjects: vi.fn(async (_now: Date, limit: number) => {
      harness.limits.push(limit)
      return rows(harness.tables.storageObjects)
    }),
    listExpiredAvatarUploads: vi.fn(async (_now: Date, limit: number) => {
      harness.limits.push(limit)
      return rows(harness.tables.storageUploads)
    }),
    markAvatarObjectForCleanupNow: noop,
    markAvatarUploadForCleanup: noop,
  }
})
vi.mock("@workspace/database/queries/avatars/references", () => ({
  findOrganizationAvatar: vi.fn(async () => null),
  findUserAvatar: vi.fn(async () => null),
  withAvatarPromotionTransaction: vi.fn(),
  removeOrganizationAvatarReference: vi.fn(),
  removeUserAvatarReference: vi.fn(),
}))

import { storageObjects, storageUploads } from "@workspace/database/schema"
import { cleanupAvatars } from "../src/avatars/lifecycle.js"

Object.assign(harness.tables, { storageObjects, storageUploads })

const avatarStorage = {
  createUploadUrl: async () => "",
  deleteObject: harness.deleteObject,
  getObject: async () => ({ body: undefined }),
  headObject: async () => ({}),
  putObject: async () => undefined,
}

describe("cleanupAvatars", () => {
  beforeEach(() => {
    harness.rowsByTable.clear()
    harness.queuesByTable.clear()
    harness.limits.length = 0
    harness.deleteObject.mockReset().mockResolvedValue(undefined)
  })

  it("bounds each invocation and resumes the remaining backlog on the next invocation", async () => {
    const rows = Array.from({ length: 1250 }, (_, index) => ({
      id: `upload-${index}`, objectId: `object-${index}`, stagedKey: `stage-${index}`, state: "delete_pending",
    }))
    harness.queuesByTable.set(storageUploads, [
      ...Array.from({ length: 10 }, (_, index) => rows.slice(index * 100, (index + 1) * 100)),
      rows.slice(1000),
    ])
    harness.rowsByTable.set(storageObjects, [])
    harness.deleteObject.mockResolvedValue(undefined)

    await cleanupAvatars(avatarStorage)
    expect(harness.deleteObject).toHaveBeenCalledTimes(1000)
    await cleanupAvatars(avatarStorage)
    expect(harness.deleteObject).toHaveBeenCalledTimes(1250)
  })

  it("continues after an object deletion fails and keeps that row available for retry", async () => {
    harness.rowsByTable.set(storageUploads, [])
    harness.rowsByTable.set(storageObjects, [
      { id: "failed", objectKey: "key-failed" },
      { id: "succeeded", objectKey: "key-succeeded" },
    ])
    harness.queuesByTable.set(storageObjects, [
      [{ id: "failed" }, { id: "succeeded" }],
      [{ id: "failed", objectKey: "key-failed" }],
      [{ id: "succeeded", objectKey: "key-succeeded" }],
    ])
    harness.deleteObject.mockImplementation(async (key: string) => {
      if (key === "key-failed") throw new Error("storage unavailable")
    })

    await cleanupAvatars(avatarStorage)
    expect(harness.deleteObject).toHaveBeenCalledTimes(2)
    await cleanupAvatars(avatarStorage)
    expect(harness.deleteObject.mock.calls.filter(([key]) => key === "key-failed").length).toBeGreaterThanOrEqual(2)
  })

  it("caps each cleanup category at ten batches per invocation", async () => {
    const rows = Array.from({ length: 100 }, (_, index) => ({
      id: `upload-${index}`, objectId: `object-${index}`, stagedKey: `stage-${index}`, state: "delete_pending",
    }))
    harness.queuesByTable.set(storageUploads, Array.from({ length: 10 }, () => rows))
    harness.queuesByTable.set(storageObjects, Array.from({ length: 10 }, () => []))
    harness.deleteObject.mockResolvedValue(undefined)

    await cleanupAvatars(avatarStorage)
    expect(harness.limits.filter((limit) => limit === 100)).toHaveLength(11)
    expect(harness.deleteObject).toHaveBeenCalledTimes(1000)
  })
})
