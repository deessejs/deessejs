import { beforeEach, describe, expect, it, vi } from "vitest"

const { listReleases, signPreview } = vi.hoisted(() => ({
  listReleases: vi.fn(),
  signPreview: vi.fn(),
}))

vi.mock("@workspace/database/queries/managed-releases/targets", () => ({
  listReadyManagedTemplateReleases: listReleases,
}))
import { getManagedTemplateReleaseSummaries } from "../src/managed-releases/template-previews.js"

const storage = { getPreviewStore: () => ({ createDownloadUrl: signPreview }) }

describe("managed template release summaries", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signPreview.mockResolvedValue("https://r2.invalid/preview?signature=short")
    listReleases.mockResolvedValue([])
  })

  it("signs the latest ready preview for five minutes", async () => {
    listReleases.mockResolvedValue([
      {
        templateId: "template-1",
        previewKey: "managed-releases/previews/template/opaque",
        createdAt: new Date("2026-11-27T10:00:00Z"),
      },
    ])

    await expect(
      getManagedTemplateReleaseSummaries(["template-1"], storage)
    ).resolves.toEqual(
      new Map([
        [
          "template-1",
          {
            installable: true,
            previewImageUrl: "https://r2.invalid/preview?signature=short",
          },
        ],
      ])
    )
    expect(signPreview).toHaveBeenCalledWith({
      key: "managed-releases/previews/template/opaque",
      expiresInSeconds: 300,
    })
  })

  it("keeps installability without a preview and does not sign absent assets", async () => {
    listReleases.mockResolvedValue([
      {
        templateId: "template-1",
        previewKey: null,
        createdAt: new Date("2026-11-27T10:00:00Z"),
      },
    ])

    await expect(
      getManagedTemplateReleaseSummaries(["template-1"], storage)
    ).resolves.toEqual(
      new Map([["template-1", { installable: true, previewImageUrl: null }]])
    )
    expect(signPreview).not.toHaveBeenCalled()
  })

  it("does no query when the source list has no managed templates", async () => {
    await expect(getManagedTemplateReleaseSummaries([], storage)).resolves.toEqual(
      new Map()
    )
    expect(listReleases).not.toHaveBeenCalled()
  })
})
