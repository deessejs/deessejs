import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  events: [] as string[],
  getAdmin: vi.fn(),
  parseRepositoryUrl: vi.fn(),
  parseDescriptor: vi.fn(),
  persist: vi.fn(),
}))

vi.mock("../src/admin/persistence.js", () => ({ getCurrentAdminActor: mocks.getAdmin }))
vi.mock("../src/templates/repository-source.js", () => ({ parseGitHubRepositoryUrl: mocks.parseRepositoryUrl }))
vi.mock("@workspace/registry/v1", () => ({ parseBlockDescriptor: mocks.parseDescriptor }))
vi.mock("../src/blocks/persistence.js", () => ({
  createOrganizationBlockDraft: vi.fn(),
  findOrganizationBlockPublication: vi.fn(),
  submitOrganizationBlockRevision: vi.fn(),
  persistOfficialBlockPublication: mocks.persist,
}))

import { createOfficialBlock } from "../src/blocks/use-cases.js"

describe("official block Core use case", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.events.length = 0
    mocks.getAdmin.mockResolvedValue({ id: "admin-1" })
    mocks.parseRepositoryUrl.mockReturnValue({ owner: "acme", repo: "blocks" })
    mocks.parseDescriptor.mockReturnValue({ success: true, data: { name: "Example" } })
    mocks.persist.mockResolvedValue({ kind: "created", row: { id: "block-1", slug: "example", name: "Example", sourceCommit: "commit-1" } })
  })

  const input = {
    userId: "admin-1",
    slug: "example",
    name: "Example",
    description: "Example block",
    category: "tools",
    access: "free" as const,
    repositoryUrl: "https://github.com/acme/blocks",
    subdirectory: "/blocks/example/",
    source: {
      resolveRevision: vi.fn().mockResolvedValue("commit-1"),
      resolve: vi.fn().mockResolvedValue({
        revision: "commit-1",
        readFile: vi.fn().mockResolvedValue(new TextEncoder().encode("{}")),
      }),
    },
  }

  it("checks admin authorization before repository access", async () => {
    mocks.getAdmin.mockResolvedValue(null)
    await expect(createOfficialBlock(input)).resolves.toEqual({ kind: "forbidden" })
    expect(input.source.resolveRevision).not.toHaveBeenCalled()
    expect(mocks.persist).not.toHaveBeenCalled()
  })

  it("validates the remote descriptor before the atomic publication write", async () => {
    mocks.getAdmin.mockImplementation(async () => {
      mocks.events.push("admin")
      return { id: "admin-1" }
    })
    input.source.resolveRevision.mockImplementation(async () => {
      mocks.events.push("revision")
      return "commit-1"
    })
    const readFile = vi.fn().mockImplementation(async () => {
      mocks.events.push("descriptor")
      return new TextEncoder().encode("{}")
    })
    input.source.resolve.mockResolvedValue({ revision: "commit-1", readFile })
    mocks.parseDescriptor.mockImplementation(() => {
      mocks.events.push("validate")
      return { success: true, data: { name: "Example" } }
    })
    mocks.persist.mockImplementation(async (value) => {
      mocks.events.push("transaction")
      expect(value).toMatchObject({
        repositoryUrl: "acme/blocks",
        subdirectory: "blocks/example",
        sourceCommit: "commit-1",
        descriptor: JSON.stringify({ name: "Example" }),
      })
      return { kind: "created", row: { id: "block-1", slug: "example", name: "Example", sourceCommit: "commit-1" } }
    })

    await expect(createOfficialBlock(input)).resolves.toMatchObject({ kind: "created" })
    expect(mocks.events).toEqual(["admin", "revision", "descriptor", "validate", "transaction"])
  })
})
