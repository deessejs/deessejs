import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  fail: vi.fn(),
  findTargetId: vi.fn(),
  findTemplateTarget: vi.fn(),
  findBlockTarget: vi.fn(),
  memberRole: vi.fn(),
  org: vi.fn(),
  orgDestination: vi.fn(),
  targetAccess: vi.fn(),
  upload: vi.fn(),
  uploadByKey: vi.fn(),
  version: vi.fn(),
  templateRequirement: vi.fn(),
  blockRequirement: vi.fn(),
  admin: vi.fn(),
  eligible: vi.fn(),
  list: vi.fn(),
  versions: vi.fn(),
  paidTargets: vi.fn(),
  withdraw: vi.fn(),
  byId: vi.fn(),
  storage: { staging: { createUploadUrl: vi.fn(), deleteObject: vi.fn() }, sealed: { createDownloadUrl: vi.fn() } },
  finalize: vi.fn(),
  entitlement: vi.fn(),
}))

vi.mock("../src/managed-releases/persistence.js", () => ({
  createManagedReleaseUpload: mocks.create,
  failManagedReleaseUpload: mocks.fail,
  findManagedBlockReleaseRequirement: mocks.blockRequirement,
  findManagedBlockTarget: mocks.findBlockTarget,
  findManagedReleaseTargetId: mocks.findTargetId,
  getManagedReleaseMemberRole: mocks.memberRole,
  findManagedReleaseOrganization: mocks.org,
  findManagedReleaseOrganizationDestination: mocks.orgDestination,
  getManagedReleaseTargetAccess: mocks.targetAccess,
  findManagedReleaseUpload: mocks.upload,
  findManagedReleaseUploadByKey: mocks.uploadByKey,
  findManagedReleaseVersion: mocks.version,
  findManagedTemplateReleaseRequirement: mocks.templateRequirement,
  findManagedTemplateTarget: mocks.findTemplateTarget,
  isCurrentManagedReleaseAdmin: mocks.admin,
  listEligibleManagedReleases: mocks.eligible,
  listManagedReleases: mocks.list,
  listManagedReleaseVersions: mocks.versions,
  listPublicPaidManagedReleaseTargets: mocks.paidTargets,
  withdrawManagedReleaseById: mocks.withdraw,
  getManagedReleaseById: mocks.byId,
  ManagedReleaseUploadExpiredError: class ManagedReleaseUploadExpiredError extends Error {},
  ManagedReleaseVersionNotNewerError: class ManagedReleaseVersionNotNewerError extends Error {},
  ManagedReleaseInsertFailedError: class ManagedReleaseInsertFailedError extends Error {},
}))
vi.mock("../src/managed-releases/finalize-upload.js", () => ({
  finalizeManagedReleaseUploadFromStaging: mocks.finalize,
  ManagedReleaseArchiveValidationError: class ManagedReleaseArchiveValidationError extends Error {},
}))
vi.mock("../src/managed-releases/storage.js", () => ({ getManagedReleaseStorage: () => mocks.storage }))
vi.mock("../src/organization/entitlement.js", () => ({ hasOrganizationProEntitlement: mocks.entitlement }))

import { beginManagedRelease, finalizeManagedRelease, listManagedReleasesForCaller } from "../src/managed-releases/use-cases.js"

const beginInput = {
  userId: "user-1", kind: "template" as const, slug: "example", destination: "deessejs",
  version: "2.0.0", digest: "a".repeat(64), descriptorDigest: "b".repeat(64),
  archiveSize: 10, idempotencyKey: "key-1",
}

describe("managed release policy use cases", () => {
  beforeEach(() => {
    for (const mock of [mocks.create, mocks.fail, mocks.findTargetId, mocks.findTemplateTarget, mocks.findBlockTarget,
      mocks.memberRole, mocks.org, mocks.orgDestination, mocks.targetAccess, mocks.upload, mocks.uploadByKey,
      mocks.version, mocks.templateRequirement, mocks.blockRequirement, mocks.admin, mocks.eligible,
      mocks.list, mocks.versions, mocks.paidTargets, mocks.withdraw, mocks.byId, mocks.finalize, mocks.entitlement,
      mocks.storage.staging.createUploadUrl, mocks.storage.staging.deleteObject, mocks.storage.sealed.createDownloadUrl]) mock.mockReset()
    mocks.findTargetId.mockResolvedValue("template-1")
    mocks.findTemplateTarget.mockResolvedValue({ ownerType: "platform", organizationId: null, slug: "example" })
    mocks.admin.mockResolvedValue(true)
    mocks.uploadByKey.mockResolvedValue(null)
    mocks.version.mockResolvedValue(null)
    mocks.versions.mockResolvedValue([{ version: "1.0.0" }])
    mocks.create.mockResolvedValue(true)
    mocks.storage.staging.createUploadUrl.mockResolvedValue("upload-url")
    mocks.entitlement.mockResolvedValue(false)
  })

  it("authorizes and checks version eligibility before creating an idempotent upload", async () => {
    await expect(beginManagedRelease(beginInput)).resolves.toMatchObject({ uploadUrl: "upload-url", alreadyPublished: false })
    expect(mocks.admin.mock.invocationCallOrder[0]).toBeLessThan(mocks.versions.mock.invocationCallOrder[0] ?? Number.MAX_SAFE_INTEGER)
    expect(mocks.versions.mock.invocationCallOrder[0]).toBeLessThan(mocks.create.mock.invocationCallOrder[0] ?? Number.MAX_SAFE_INTEGER)
    expect(mocks.storage.staging.createUploadUrl.mock.invocationCallOrder[0]).toBeGreaterThan(mocks.create.mock.invocationCallOrder[0] ?? 0)
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ requestFingerprint: expect.any(String), createdBy: "user-1" }))
  })

  it("resumes the matching idempotency attempt without creating another row", async () => {
    const attempt = {
      id: "upload-1", idempotencyKey: "key-1", requestFingerprint: "", kind: "template" as const,
      templateId: "template-1", blockPublicationId: null, version: "2.0.0", digest: "a".repeat(64),
      descriptorDigest: "b".repeat(64), state: "pending" as const, expiresAt: new Date(Date.now() + 60_000), stagedKey: "staging/1",
    }
    const { createHash } = await import("node:crypto")
    attempt.requestFingerprint = createHash("sha256").update(Buffer.from(JSON.stringify({ ...beginInput, destination: "deessejs" }))).digest("hex")
    mocks.uploadByKey.mockResolvedValue(attempt)
    mocks.storage.staging.createUploadUrl.mockResolvedValue("resumed-url")
    await expect(beginManagedRelease(beginInput)).resolves.toMatchObject({ uploadId: "upload-1", uploadUrl: "resumed-url" })
    expect(mocks.create).not.toHaveBeenCalled()
    expect(mocks.versions).not.toHaveBeenCalled()
  })

  it("rechecks authorization before the finalization effect", async () => {
    mocks.upload.mockResolvedValue({
      id: "upload-1", createdBy: "user-1", kind: "template", templateId: "template-1",
      blockPublicationId: null, organizationId: null, state: "pending", expiresAt: new Date(Date.now() + 60_000),
    })
    mocks.finalize.mockResolvedValue({ release: { id: "release-1" } })
    await expect(finalizeManagedRelease({ uploadId: "upload-1", userId: "user-1" })).resolves.toEqual({ release: { id: "release-1" } })
    expect(mocks.admin.mock.invocationCallOrder[0]).toBeLessThan(mocks.finalize.mock.invocationCallOrder[0] ?? Number.MAX_SAFE_INTEGER)
  })

  it("keeps paid releases hidden when the caller has no assigned Pro seat", async () => {
    mocks.list.mockResolvedValue([
      { kind: "template", templateId: "free-1", blockPublicationId: null, previewKey: null },
      { kind: "template", templateId: "paid-1", blockPublicationId: null, previewKey: null },
    ])
    mocks.paidTargets.mockResolvedValue({ templateIds: ["paid-1"], blockPublicationIds: [] })
    await expect(listManagedReleasesForCaller({ userId: "user-1" })).resolves.toMatchObject({ releases: [{ templateId: "free-1", hasPreview: false }] })
  })
})
