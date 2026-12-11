import { createHash } from "node:crypto"
import { Readable } from "node:stream"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { persistFinalize, inspectArchive } = vi.hoisted(() => ({
  persistFinalize: vi.fn(),
  inspectArchive: vi.fn(),
}))

vi.mock("../src/managed-releases/persistence.js", () => ({
  finalizeManagedReleaseUpload: persistFinalize,
}))

vi.mock("@workspace/registry/v1", () => ({
  MAX_MANAGED_ARCHIVE_BYTES: 1024,
  inspectManagedReleaseArchive: inspectArchive,
}))

import { finalizeManagedReleaseUploadFromStaging } from "../src/managed-releases/finalize-upload.js"

const archive = Buffer.from("synthetic archive")
const upload = {
  id: "upload-1",
  idempotencyKey: "key-1",
  requestFingerprint: "fingerprint",
  kind: "template" as const,
  ownerType: "platform" as const,
  organizationId: null,
  templateId: "template-1",
  blockPublicationId: null,
  slug: "example",
  version: "1.0.0",
  digest: createHash("sha256").update(archive).digest("hex"),
  descriptorDigest: "descriptor-digest",
  archiveSize: archive.byteLength,
  stagedKey: "staging/upload-1",
  state: "pending" as const,
  fence: 0,
  expiresAt: new Date("2027-01-01T00:00:00.000Z"),
  createdBy: "user-1",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
}

function stores() {
  return {
    staging: {
      getObject: vi.fn().mockResolvedValue({ body: Readable.from([archive]) }),
      deleteObject: vi.fn().mockResolvedValue(undefined),
    },
    sealed: {
      putObject: vi.fn().mockResolvedValue(undefined),
      deleteObject: vi.fn().mockResolvedValue(undefined),
    },
  }
}

describe("managed release finalization use case", () => {
  beforeEach(() => {
    persistFinalize.mockReset()
    inspectArchive.mockReset().mockResolvedValue({ descriptorDigest: "descriptor-digest" })
  })

  it("rejects archive digest mismatch before sealing or DB finalization", async () => {
    const storage = stores()
    await expect(finalizeManagedReleaseUploadFromStaging({
      upload: { ...upload, digest: "wrong" },
      targetId: "template-1",
      publishedBy: "user-1",
      ...storage,
    })).rejects.toMatchObject({
      fields: {
        code: "MANAGED_RELEASE_ARCHIVE_INVALID",
        failure: {
          category: "bad-request",
          safeMessage: "Uploaded archive size or digest does not match the publish request.",
        },
      },
    })
    expect(storage.sealed.putObject).not.toHaveBeenCalled()
    expect(persistFinalize).not.toHaveBeenCalled()
    expect(storage.staging.deleteObject).not.toHaveBeenCalled()
  })

  it("seals then finalizes and deletes staging only after success", async () => {
    const storage = stores()
    persistFinalize.mockImplementation(async (input) => {
      await input.sealArtifacts({ archiveKey: "sealed/archive", previewKey: null })
      return { release: { id: "release-1" } }
    })

    await expect(finalizeManagedReleaseUploadFromStaging({
      upload,
      targetId: "template-1",
      publishedBy: "user-1",
      ...storage,
    })).resolves.toEqual({ release: { id: "release-1" } })
    expect(storage.sealed.putObject).toHaveBeenCalledOnce()
    expect(storage.staging.deleteObject).toHaveBeenCalledWith(upload.stagedKey)
  })

  it("removes sealed artifacts after a failed finalization and keeps staging for retry", async () => {
    const storage = stores()
    persistFinalize.mockImplementation(async (input) => {
      await input.sealArtifacts({ archiveKey: "sealed/archive", previewKey: null })
      throw new Error("finalization failed")
    })

    await expect(finalizeManagedReleaseUploadFromStaging({
      upload,
      targetId: "template-1",
      publishedBy: "user-1",
      ...storage,
    })).rejects.toThrow("finalization failed")
    expect(storage.sealed.deleteObject).toHaveBeenCalledWith("sealed/archive")
    expect(storage.staging.deleteObject).not.toHaveBeenCalled()
  })
})
