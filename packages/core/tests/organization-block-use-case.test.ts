import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  member: vi.fn(),
  transaction: {
    findManagingRole: vi.fn(),
    insertDraft: vi.fn(),
  },
  withTransaction: vi.fn(),
  parseDescriptor: vi.fn(),
  parseRepositoryUrl: vi.fn(),
}))

vi.mock("@workspace/database/queries/blocks/catalog", () => ({
  findOrganizationBlockPublicationRow: vi.fn(),
  findPublishedBlockRow: vi.fn(),
  listOfficialBlockPublicationRows: vi.fn(),
  listOrganizationBlockPublicationRows: vi.fn(),
  listPublishedBlockRows: vi.fn(),
}))
vi.mock("@workspace/database/queries/blocks/publications", () => ({
  withOfficialBlockPublicationTransaction: vi.fn(),
  listPendingBlockPublicationRows: vi.fn(),
  rejectBlockPublicationRow: vi.fn(),
  withBlockPublicationApprovalTransaction: vi.fn(),
}))
vi.mock("@workspace/database/queries/blocks/drafts", () => ({
  withOrganizationBlockDraftTransaction: mocks.withTransaction,
}))
vi.mock("../src/organization/membership.js", () => ({ findOrganizationForMember: mocks.member }))
vi.mock("@workspace/registry/v1", () => ({
  parseBlockDescriptor: mocks.parseDescriptor,
}))
vi.mock("../src/templates/repository-source.js", () => ({ parseGitHubRepositoryUrl: mocks.parseRepositoryUrl }))

import { createOrganizationBlock } from "../src/blocks/use-cases.js"

describe("organization block creation policy", () => {
  beforeEach(() => {
    mocks.member.mockReset().mockResolvedValue({ id: "org-1", slug: "acme", role: "owner" })
    mocks.transaction.findManagingRole.mockReset().mockResolvedValue("owner")
    mocks.transaction.insertDraft.mockReset().mockResolvedValue({ id: "block-1", sourceCommit: "commit-1" })
    mocks.withTransaction.mockReset().mockImplementation((work) => work(mocks.transaction))
    mocks.parseRepositoryUrl.mockReset().mockReturnValue({ owner: "acme", repo: "example" })
    mocks.parseDescriptor.mockReset().mockReturnValue({ success: true, data: { name: "Example" } })
  })

  const input = {
    userId: "user-1", organizationSlug: "acme", slug: "example", name: "Example",
    description: "Example block", category: "tools", repositoryUrl: "https://github.com/acme/example",
    subdirectory: "blocks/example", source: {
      resolveRevision: vi.fn().mockResolvedValue("commit-1"),
      resolve: vi.fn().mockResolvedValue({ revision: "commit-1", readFile: vi.fn().mockResolvedValue(new TextEncoder().encode("{}")) }),
    },
  }

  it("checks manager access before GitHub and rechecks it inside the write transaction", async () => {
    const result = await createOrganizationBlock(input)
    expect(result.kind).toBe("created")
    expect(mocks.member.mock.invocationCallOrder[0]).toBeLessThan(input.source.resolveRevision.mock.invocationCallOrder[0] ?? Number.MAX_SAFE_INTEGER)
    expect(input.source.resolveRevision.mock.invocationCallOrder[0]).toBeLessThan(mocks.withTransaction.mock.invocationCallOrder[0] ?? Number.MAX_SAFE_INTEGER)
    expect(mocks.transaction.findManagingRole.mock.invocationCallOrder[0]).toBeLessThan(mocks.transaction.insertDraft.mock.invocationCallOrder[0] ?? Number.MAX_SAFE_INTEGER)
  })

  it("blocks the write if the role changes before the transaction recheck", async () => {
    mocks.transaction.findManagingRole.mockResolvedValue("member")
    await expect(createOrganizationBlock(input)).resolves.toMatchObject({ kind: "forbidden" })
    expect(input.source.resolveRevision).toHaveBeenCalledOnce()
    expect(mocks.transaction.insertDraft).not.toHaveBeenCalled()
  })

  it("does not contact GitHub for a non-managing member", async () => {
    mocks.member.mockResolvedValue({ id: "org-1", slug: "acme", role: "member" })
    await expect(createOrganizationBlock(input)).resolves.toMatchObject({ kind: "forbidden" })
    expect(input.source.resolveRevision).not.toHaveBeenCalled()
    expect(mocks.withTransaction).not.toHaveBeenCalled()
  })
})
