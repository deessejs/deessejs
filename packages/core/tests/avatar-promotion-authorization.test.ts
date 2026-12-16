import { beforeEach, describe, expect, it, vi } from "vitest"

const { transaction, withTransaction } = vi.hoisted(() => ({
  transaction: {
    lockPendingUpload: vi.fn(),
    lockOrganizationRole: vi.fn(),
    promote: vi.fn(),
  },
  withTransaction: vi.fn(),
}))

vi.mock("@workspace/database/queries/avatars/references", () => ({
  withAvatarPromotionTransaction: withTransaction,
}))

import { promoteAvatarUpload } from "../src/avatars/persistence.js"

describe("avatar promotion authorization", () => {
  beforeEach(() => {
    transaction.lockPendingUpload.mockReset().mockResolvedValue(true)
    transaction.lockOrganizationRole.mockReset().mockResolvedValue("member")
    transaction.promote.mockReset().mockResolvedValue(undefined)
    withTransaction.mockReset().mockImplementation((work) => work(transaction))
  })

  it("rejects an organization member before promoting the upload", async () => {
    await expect(
      promoteAvatarUpload({
        target: { kind: "organization", organizationId: "org-1", userId: "user-1" },
        uploadId: "upload-1",
        objectId: "object-1",
        byteSize: 128,
        verifiedAt: new Date("2026-01-01T00:00:00.000Z"),
      })
    ).rejects.toMatchObject({ fields: { code: "AVATAR_ACCESS_DENIED" } })

    expect(transaction.lockPendingUpload).toHaveBeenCalledWith("upload-1")
    expect(transaction.lockOrganizationRole).toHaveBeenCalledWith("user-1", "org-1")
    expect(transaction.promote).not.toHaveBeenCalled()
  })
})
