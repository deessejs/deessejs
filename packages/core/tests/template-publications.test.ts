import { beforeEach, describe, expect, it, vi } from "vitest"

const { transaction, withReview } = vi.hoisted(() => ({
  transaction: {
    findUserRole: vi.fn(),
    findPendingPublicationTemplateId: vi.fn(),
    findPublicationTemplateId: vi.fn(),
    lockTemplateById: vi.fn(),
    listCurrentPublicationImages: vi.fn(),
    supersedeCurrentPublications: vi.fn(),
    lockPendingPublication: vi.fn(),
    getImageReferenceState: vi.fn(),
    markImageForCleanup: vi.fn(),
    approvePendingPublication: vi.fn(),
    rejectPendingPublication: vi.fn(),
  },
  withReview: vi.fn(),
}))

vi.mock("@workspace/database/queries/template/publications", () => ({
  withTemplatePublicationReview: withReview,
}))

import {
  approveTemplatePublication,
  rejectTemplatePublication,
} from "../src/templates/publications.js"

describe("template publication Core use cases", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    transaction.findUserRole.mockResolvedValue("admin")
    transaction.findPendingPublicationTemplateId.mockResolvedValue("template-1")
    transaction.findPublicationTemplateId.mockResolvedValue("template-1")
    transaction.lockTemplateById.mockResolvedValue(undefined)
    transaction.listCurrentPublicationImages.mockResolvedValue([])
    transaction.supersedeCurrentPublications.mockResolvedValue(undefined)
    transaction.lockPendingPublication.mockResolvedValue({ id: "publication-1", imageObjectId: "image-1" })
    transaction.getImageReferenceState.mockResolvedValue({
      hasWorkingReference: false,
      hasCurrentPublication: false,
      hasPendingPublication: false,
    })
    transaction.markImageForCleanup.mockResolvedValue(undefined)
    transaction.approvePendingPublication.mockResolvedValue({
      kind: "approved",
      id: "publication-1",
      publicationState: "current",
    })
    transaction.rejectPendingPublication.mockResolvedValue({ id: "publication-1" })
    withReview.mockImplementation((work) => work(transaction))
  })

  it("keeps superseding and unreferenced image cleanup decisions in Core", async () => {
    transaction.listCurrentPublicationImages.mockResolvedValue([
      { imageObjectId: "old-image" },
      { imageObjectId: "old-image" },
      { imageObjectId: null },
      { imageObjectId: "shared-image" },
    ])
    transaction.getImageReferenceState.mockImplementation(async (imageObjectId: string) => ({
      hasWorkingReference: false,
      hasCurrentPublication: imageObjectId === "shared-image",
      hasPendingPublication: false,
    }))

    await expect(approveTemplatePublication({
      publicationId: "publication-1",
      adminUserId: "admin-1",
      reviewedAt: new Date("2026-12-08T10:00:00.000Z"),
      reviewReason: null,
    })).resolves.toEqual({ kind: "approved", id: "publication-1", publicationState: "current" })

    expect(transaction.lockTemplateById).toHaveBeenCalledWith("template-1")
    expect(transaction.supersedeCurrentPublications).toHaveBeenCalledWith("template-1", "superseded")
    expect(transaction.getImageReferenceState).toHaveBeenCalledTimes(2)
    expect(transaction.markImageForCleanup).toHaveBeenCalledTimes(1)
    expect(transaction.markImageForCleanup).toHaveBeenCalledWith("old-image", "delete_pending", expect.any(Date))
    expect(transaction.approvePendingPublication).toHaveBeenCalledWith({
      publicationId: "publication-1",
      adminUserId: "admin-1",
      reviewedAt: new Date("2026-12-08T10:00:00.000Z"),
      reviewReason: null,
      reviewStatus: "approved",
      publicationState: "current",
    })
  })

  it("checks image reference facts in Core before scheduling rejected image cleanup", async () => {
    transaction.getImageReferenceState.mockResolvedValue({
      hasWorkingReference: false,
      hasCurrentPublication: true,
      hasPendingPublication: false,
    })

    await expect(rejectTemplatePublication({
      publicationId: "publication-1",
      adminUserId: "admin-1",
      reviewedAt: new Date("2026-12-08T10:00:00.000Z"),
      reviewReason: "Out of scope",
    })).resolves.toEqual({ kind: "rejected", id: "publication-1" })

    expect(transaction.lockTemplateById).toHaveBeenCalledWith("template-1")
    expect(transaction.lockPendingPublication).toHaveBeenCalledWith("publication-1")
    expect(transaction.rejectPendingPublication).toHaveBeenCalledWith({
      publicationId: "publication-1",
      adminUserId: "admin-1",
      reviewedAt: new Date("2026-12-08T10:00:00.000Z"),
      reviewReason: "Out of scope",
      reviewStatus: "rejected",
      imageObjectId: null,
    })
    expect(transaction.markImageForCleanup).not.toHaveBeenCalled()
  })

  it("keeps transaction failures observable for rollback", async () => {
    transaction.markImageForCleanup.mockRejectedValue(new Error("cleanup write failed"))
    transaction.listCurrentPublicationImages.mockResolvedValue([{ imageObjectId: "old-image" }])

    await expect(approveTemplatePublication({
      publicationId: "publication-1",
      adminUserId: "admin-1",
      reviewedAt: new Date(),
      reviewReason: null,
    })).rejects.toThrow("cleanup write failed")
    expect(transaction.approvePendingPublication).not.toHaveBeenCalled()
  })
})
