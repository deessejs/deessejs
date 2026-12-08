import { beforeEach, describe, expect, it, vi } from "vitest"

const { transaction, withTransaction, acquireRepository, storePreview, memberForUser } = vi.hoisted(() => ({
  transaction: {
    findManagingMemberRole: vi.fn(),
    findDuplicateTemplate: vi.fn(),
    insertTemplate: vi.fn(),
    insertSnapshot: vi.fn(),
    findPendingPublication: vi.fn(),
    findPublicationTemplateId: vi.fn(),
    lockTemplateById: vi.fn(),
    lockPendingPublication: vi.fn(),
    withdrawPublication: vi.fn(),
    getImageReferenceState: vi.fn(),
    markImageForCleanup: vi.fn(),
  },
  withTransaction: vi.fn(),
  acquireRepository: vi.fn(),
  storePreview: vi.fn(),
  memberForUser: vi.fn(),
}))

vi.mock("@workspace/database/queries/organization/templates", () => ({
  findOrganizationTemplateForSubmission: vi.fn(),
  listCurrentOrganizationTemplatePublicationRows: vi.fn(),
  listOrganizationTemplatePublicationRows: vi.fn(),
  listOrganizationTemplateRows: vi.fn(),
  withOrganizationTemplateMutation: withTransaction,
}))

vi.mock("@workspace/database/queries/organization/membership", () => ({
  findOrganizationForMember: vi.fn(),
  findOrganizationForMemberById: memberForUser,
  findOrganizationsForMember: vi.fn(),
}))

vi.mock("../src/templates/repository-acquisition.js", () => ({
  acquireTemplateRepository: acquireRepository,
  InvalidTemplateSourceError: class InvalidTemplateSourceError extends Error {},
}))

vi.mock("../src/templates/repository-preview.js", () => ({
  storeTemplateRepositoryPreview: storePreview,
}))

import {
  createOrganizationTemplate,
  withdrawOrganizationTemplateSubmission,
} from "../src/templates/organization-persistence.js"

const input = {
  userId: "user-1",
  organizationId: "org-1",
  template: {
    slug: "example",
    name: "Example",
    descriptionOverride: null,
    sourceType: "github" as const,
    category: "tools",
    labels: [],
    licenseFallback: null,
  },
  repositoryUrl: "https://github.com/acme/example",
  repositoryProvider: {},
  previewSource: {},
  previewStorage: () => ({}),
  snapshot: {
    repositoryName: "example",
    repositoryDescription: null,
    canonicalUrl: "https://github.com/acme/example",
    license: null,
    topics: [],
    readme: null,
    repositoryUpdatedAt: null,
    stars: 0,
    fetchedAt: new Date("2026-01-01T00:00:00.000Z"),
    previewImageObjectId: null,
  },
}

describe("organization template mutation policy", () => {
  beforeEach(() => {
    memberForUser.mockReset().mockResolvedValue({ id: "org-1", slug: "acme", role: "owner" })
    transaction.findManagingMemberRole.mockReset().mockResolvedValue("owner")
    transaction.findDuplicateTemplate.mockReset().mockResolvedValue(false)
    transaction.insertTemplate.mockReset().mockResolvedValue({ id: "template-1", slug: "example", name: "Example" })
    transaction.insertSnapshot.mockReset().mockResolvedValue(undefined)
    transaction.findPendingPublication.mockReset().mockResolvedValue({ id: "publication-1" })
    transaction.findPublicationTemplateId.mockReset().mockResolvedValue("template-1")
    transaction.lockTemplateById.mockReset().mockResolvedValue(undefined)
    transaction.lockPendingPublication.mockReset().mockResolvedValue({ id: "publication-1", imageObjectId: "image-1" })
    transaction.withdrawPublication.mockReset().mockResolvedValue(undefined)
    transaction.getImageReferenceState.mockReset().mockResolvedValue({
      hasWorkingReference: false,
      hasCurrentPublication: false,
      hasPendingPublication: false,
    })
    transaction.markImageForCleanup.mockReset().mockResolvedValue(undefined)
    withTransaction.mockReset().mockImplementation((work) => work(transaction))
    acquireRepository.mockReset().mockResolvedValue({
      owner: "acme",
      repo: "example",
      snapshot: {
        repositoryName: "example",
        repositoryDescription: null,
        canonicalUrl: "https://github.com/acme/example",
        license: null,
        topics: [],
        readme: null,
        repositoryUpdatedAt: null,
        stars: 0,
        fetchedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    })
    storePreview.mockReset().mockResolvedValue("preview-1")
  })

  it("rejects a non-managing role before any write", async () => {
    transaction.findManagingMemberRole.mockResolvedValue("member")

    await expect(createOrganizationTemplate(input)).resolves.toEqual({ kind: "forbidden" })
    expect(transaction.findDuplicateTemplate).not.toHaveBeenCalled()
    expect(transaction.insertTemplate).not.toHaveBeenCalled()
  })

  it("rejects a non-managing member before repository or preview access", async () => {
    memberForUser.mockResolvedValue({ id: "org-1", slug: "acme", role: "member" })

    await expect(createOrganizationTemplate(input)).resolves.toEqual({ kind: "forbidden" })
    expect(acquireRepository).not.toHaveBeenCalled()
    expect(storePreview).not.toHaveBeenCalled()
    expect(withTransaction).not.toHaveBeenCalled()
  })

  it("applies Core-owned defaults and preserves template then snapshot ordering", async () => {
    const result = await createOrganizationTemplate(input)

    expect(result).toEqual({
      kind: "created",
      template: { id: "template-1", slug: "example", name: "Example" },
    })
    expect(transaction.findDuplicateTemplate.mock.invocationCallOrder[0]).toBeLessThan(transaction.insertTemplate.mock.invocationCallOrder[0] ?? Number.MAX_SAFE_INTEGER)
    expect(transaction.insertTemplate).toHaveBeenCalledWith({
      organizationId: "org-1",
      template: { ...input.template, owner: "acme", repo: "example", access: "free", imageName: null, sortOrder: 0 },
    })
    expect(acquireRepository.mock.invocationCallOrder[0]).toBeLessThan(withTransaction.mock.invocationCallOrder[0] ?? Number.MAX_SAFE_INTEGER)
    expect(storePreview.mock.invocationCallOrder[0]).toBeLessThan(withTransaction.mock.invocationCallOrder[0] ?? Number.MAX_SAFE_INTEGER)
    expect(transaction.insertTemplate.mock.invocationCallOrder[0]).toBeLessThan(transaction.insertSnapshot.mock.invocationCallOrder[0] ?? Number.MAX_SAFE_INTEGER)
  })

  it("propagates snapshot failure so the transaction wrapper can roll back", async () => {
    transaction.insertSnapshot.mockRejectedValue(new Error("snapshot failed"))

    await expect(createOrganizationTemplate(input)).rejects.toThrow("snapshot failed")
    expect(transaction.insertTemplate).toHaveBeenCalledOnce()
    expect(transaction.insertSnapshot).toHaveBeenCalledOnce()
  })

  it("lets Core decide image cleanup from the separate reference facts", async () => {
    await expect(withdrawOrganizationTemplateSubmission({
      userId: "user-1", organizationId: "org-1", templateId: "template-1",
    })).resolves.toEqual({ kind: "withdrawn", id: "publication-1" })
    expect(transaction.getImageReferenceState).toHaveBeenCalledWith("image-1")
    expect(transaction.markImageForCleanup).toHaveBeenCalledWith("image-1", expect.any(Date))

    transaction.getImageReferenceState.mockResolvedValue({
      hasWorkingReference: false,
      hasCurrentPublication: true,
      hasPendingPublication: false,
    })
    await withdrawOrganizationTemplateSubmission({
      userId: "user-1", organizationId: "org-1", templateId: "template-1",
    })
    expect(transaction.markImageForCleanup).toHaveBeenCalledOnce()
  })
})
