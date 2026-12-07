import { beforeEach, describe, expect, it, vi } from "vitest"
import sharp from "sharp"
import type { TemplateSourceAdapter } from "@workspace/registry/v1"
import type { TemplateImageStorage } from "../src/templates/storage-port.js"

const harness = vi.hoisted(() => ({
  events: [] as string[],
  inserted: [] as Array<Record<string, unknown>>,
}))

vi.mock("@workspace/database", () => ({
  db: {
    insert: vi.fn(() => ({
      values: vi.fn(async (row: Record<string, unknown>) => {
        harness.events.push("record")
        harness.inserted.push(row)
      }),
    })),
  },
  storageObjects: "storageObjects",
}))

import { storeTemplateRepositoryPreview } from "../src/templates/repository-preview.js"

const descriptor = (previewImage?: string) => ({
  $schema: "https://app.deessejs.com/schema/template/v1.json",
  formatVersion: 1,
  name: "Starter",
  title: "Starter",
  description: "A starter template",
  type: "template:starter",
  version: "1.0.0",
  excludes: [],
  ...(previewImage ? { previewImage } : {}),
})

function templateSource(input: {
  descriptor: Record<string, unknown>
  image?: Uint8Array
}): TemplateSourceAdapter {
  const files = new Map<string, Uint8Array>([
    [
      "deesse-template.json",
      new TextEncoder().encode(JSON.stringify(input.descriptor)),
    ],
  ])
  if (input.image) files.set("preview.png", input.image)

  return {
    resolve: vi.fn(async () => ({
      repository: "acme/starter",
      revision: "a".repeat(40),
      entries: input.image
        ? [
            {
              path: "preview.png",
              mode: "100644",
              type: "blob" as const,
              sha: "b".repeat(40),
              size: input.image.byteLength,
            },
          ]
        : [],
      readFile: async (path: string) => {
        const file = files.get(path)
        if (!file) throw new Error(`Missing fixture file: ${path}`)
        return file
      },
    })),
    resolveDescriptor: vi.fn(),
    resolveRevision: vi.fn(),
  }
}

function imageStorage(onPut: () => void): TemplateImageStorage {
  return {
    createUploadUrl: vi.fn().mockResolvedValue(""),
    deleteObject: vi.fn().mockResolvedValue(undefined),
    getObject: vi.fn().mockResolvedValue({ body: undefined }),
    headObject: vi.fn().mockResolvedValue({}),
    putObject: vi.fn(async () => onPut()),
  }
}

describe("storeTemplateRepositoryPreview", () => {
  beforeEach(() => {
    harness.events.length = 0
    harness.inserted.length = 0
  })

  it("keeps missing and unsafe optional preview paths as no-ops", async () => {
    const storage = imageStorage(() => harness.events.push("upload"))
    const getStorage = vi.fn(() => storage)

    const missing = await storeTemplateRepositoryPreview(
      { owner: "acme", repo: "starter" },
      {
        source: templateSource({ descriptor: descriptor() }),
        storage: getStorage,
      }
    )
    const unsafe = await storeTemplateRepositoryPreview(
      { owner: "acme", repo: "starter" },
      {
        source: templateSource({ descriptor: descriptor("../outside.png") }),
        storage: getStorage,
      }
    )

    expect(missing).toBeNull()
    expect(unsafe).toBeNull()
    expect(getStorage).not.toHaveBeenCalled()
    expect(harness.inserted).toHaveLength(0)
  })

  it("normalizes the image, uploads it before recording storage metadata", async () => {
    const png = await sharp({
      create: {
        width: 1,
        height: 1,
        channels: 4,
        background: { r: 12, g: 34, b: 56, alpha: 1 },
      },
    })
      .png()
      .toBuffer()
    const storage = imageStorage(() => harness.events.push("upload"))

    const id = await storeTemplateRepositoryPreview(
      { owner: "acme", repo: "starter" },
      {
        source: templateSource({
          descriptor: descriptor("preview.png"),
          image: png,
        }),
        storage,
      }
    )

    expect(id).toMatch(/^[0-9a-f-]{36}$/)
    expect(harness.events).toEqual(["upload", "record"])
    expect(storage.putObject).toHaveBeenCalledWith(
      expect.objectContaining({
        key: `template-previews/${id}.webp`,
        contentType: "image/webp",
        ifNoneMatch: "*",
      })
    )
    expect(harness.inserted).toEqual([
      expect.objectContaining({
        id,
        objectKey: `template-previews/${id}.webp`,
        state: "ready",
        contentType: "image/webp",
      }),
    ])
  })
})
