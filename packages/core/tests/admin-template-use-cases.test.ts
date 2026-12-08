import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  events: [] as string[],
  getAdmin: vi.fn(),
  listRows: vi.fn(),
  slugExists: vi.fn(),
  persistCreate: vi.fn(),
  persistUpdate: vi.fn(),
  getReleaseSummaries: vi.fn(),
  acquireRepository: vi.fn(),
  storePreview: vi.fn(),
}))

vi.mock("../src/admin/persistence.js", () => ({ getCurrentAdminActor: mocks.getAdmin }))
vi.mock("../src/templates/admin-persistence.js", () => ({
  persistAdminPlatformTemplate: mocks.persistCreate,
  listAdminPlatformTemplates: mocks.listRows,
  platformTemplateSlugExists: mocks.slugExists,
  persistAdminPlatformTemplateUpdate: mocks.persistUpdate,
}))
vi.mock("../src/managed-releases/providers.js", () => ({
  getManagedTemplateReleaseSummaries: mocks.getReleaseSummaries,
}))
vi.mock("../src/templates/repository-acquisition.js", () => ({
  acquireTemplateRepository: mocks.acquireRepository,
  InvalidTemplateSourceError: class InvalidTemplateSourceError extends Error {},
  TemplateSourceFetchError: class TemplateSourceFetchError extends Error {},
}))
vi.mock("../src/templates/repository-preview.js", () => ({ storeTemplateRepositoryPreview: mocks.storePreview }))

import {
  createAdminPlatformTemplate,
  listAdminPlatformTemplatesForCaller,
} from "../src/templates/admin-use-cases.js"

describe("admin template Core use cases", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.events.length = 0
  })

  it("rejects a non-admin before slug, provider, preview, or database work", async () => {
    mocks.getAdmin.mockResolvedValue(null)
    await expect(createAdminPlatformTemplate({
      userId: "user-1",
      slug: "example",
      name: "Example",
      descriptionOverride: null,
      repositoryUrl: "https://github.com/acme/example",
      sourceType: "github",
      category: "tools",
      labels: [],
      licenseFallback: null,
      access: "free",
      imageName: null,
    }, {
      repositoryProvider: {} as never,
      previewSource: {} as never,
      previewStorage: {} as never,
    })).resolves.toEqual({ kind: "forbidden" })
    expect(mocks.slugExists).not.toHaveBeenCalled()
    expect(mocks.acquireRepository).not.toHaveBeenCalled()
    expect(mocks.storePreview).not.toHaveBeenCalled()
    expect(mocks.persistCreate).not.toHaveBeenCalled()
  })

  it("keeps duplicate check, provider, optional preview, then atomic write order", async () => {
    mocks.getAdmin.mockImplementation(async () => {
      mocks.events.push("admin")
      return { id: "user-1" }
    })
    mocks.slugExists.mockImplementation(async () => {
      mocks.events.push("slug")
      return false
    })
    mocks.acquireRepository.mockImplementation(async () => {
      mocks.events.push("repository")
      return {
        owner: "acme",
        repo: "example",
        snapshot: { repositoryName: "Example", canonicalUrl: "https://github.com/acme/example" },
      }
    })
    mocks.storePreview.mockImplementation(async () => {
      mocks.events.push("preview")
      return "preview-1"
    })
    mocks.persistCreate.mockImplementation(async (input) => {
      mocks.events.push("transaction")
      expect(input).toMatchObject({
        descriptionOverride: null,
        licenseFallback: null,
        imageName: null,
        previewImageObjectId: "preview-1",
      })
      return { kind: "created", row: { id: "template-1", slug: "example", name: "Example" } }
    })

    await expect(createAdminPlatformTemplate({
      userId: "user-1",
      slug: "example",
      name: "Example",
      descriptionOverride: "",
      repositoryUrl: "https://github.com/acme/example",
      sourceType: "github",
      category: "tools",
      labels: [],
      licenseFallback: "",
      access: "free",
      imageName: undefined,
    }, {
      repositoryProvider: {} as never,
      previewSource: {} as never,
      previewStorage: {} as never,
    })).resolves.toMatchObject({ kind: "created", row: { id: "template-1" } })

    expect(mocks.events).toEqual(["admin", "slug", "repository", "preview", "transaction"])
  })

  it("keeps installation and release preview interpretation in Core", async () => {
    mocks.getAdmin.mockResolvedValue({ id: "user-1" })
    mocks.listRows.mockResolvedValue({
      rows: [
        { id: "github", sourceType: "github" },
        { id: "managed", sourceType: "managed" },
      ],
      publicationIds: ["managed"],
    })
    mocks.getReleaseSummaries.mockResolvedValue(new Map([
      ["managed", { previewImageUrl: "https://preview.test/image.webp" }],
    ]))

    await expect(listAdminPlatformTemplatesForCaller({ userId: "user-1" })).resolves.toEqual({
      kind: "listed",
      publicationIds: ["managed"],
      rows: [
        { id: "github", sourceType: "github", installable: true, previewImageUrl: null },
        { id: "managed", sourceType: "managed", installable: true, previewImageUrl: "https://preview.test/image.webp" },
      ],
    })
  })
})
