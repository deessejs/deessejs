import { withTemplatePublicationReview, type TemplatePublicationReviewTransaction } from "@workspace/database/queries/template/publications"

function hasActiveImageReference(state: Awaited<ReturnType<TemplatePublicationReviewTransaction["getImageReferenceState"]>>) {
  return state.hasWorkingReference || state.hasCurrentPublication || state.hasPendingPublication
}

async function scheduleImageCleanupIfUnreferenced(
  transaction: TemplatePublicationReviewTransaction,
  imageObjectId: string
) {
  const state = await transaction.getImageReferenceState(imageObjectId)
  if (!hasActiveImageReference(state)) {
    await transaction.markImageForCleanup(imageObjectId, "delete_pending", new Date())
  }
}

export async function approveTemplatePublication(input: {
  publicationId: string
  adminUserId: string
  reviewedAt: Date
  reviewReason: string | null
}) {
  return withTemplatePublicationReview(async (transaction) => {
    if ((await transaction.findUserRole(input.adminUserId)) !== "admin") {
      return { kind: "forbidden" as const }
    }

    const templateId = await transaction.findPendingPublicationTemplateId(input.publicationId)
    if (!templateId) return { kind: "not-pending" as const }

    if (!(await transaction.lockTemplateById(templateId))) {
      return { kind: "not-pending" as const }
    }
    const currentPublications = await transaction.listCurrentPublicationImages(templateId)
    await transaction.supersedeCurrentPublications(templateId, "superseded")

    const supersededImageIds = new Set(
      currentPublications
        .map((publication) => publication.imageObjectId)
        .filter((imageObjectId): imageObjectId is string => imageObjectId !== null)
    )
    for (const imageObjectId of supersededImageIds) {
      await scheduleImageCleanupIfUnreferenced(transaction, imageObjectId)
    }

    return transaction.approvePendingPublication({
      ...input,
      reviewStatus: "approved",
      publicationState: "current",
    })
  })
}

export async function rejectTemplatePublication(input: {
  publicationId: string
  adminUserId: string
  reviewedAt: Date
  reviewReason: string
}) {
  return withTemplatePublicationReview(async (transaction) => {
    if ((await transaction.findUserRole(input.adminUserId)) !== "admin") {
      return { kind: "forbidden" as const }
    }

    const templateId = await transaction.findPublicationTemplateId(input.publicationId)
    if (!templateId) return { kind: "not-pending" as const }

    if (!(await transaction.lockTemplateById(templateId))) {
      return { kind: "not-pending" as const }
    }
    const pending = await transaction.lockPendingPublication(input.publicationId)
    if (!pending) return { kind: "not-pending" as const }

    const rejected = await transaction.rejectPendingPublication({
      ...input,
      reviewStatus: "rejected",
      imageObjectId: null,
    })
    if (!rejected) return { kind: "not-pending" as const }
    if (pending.imageObjectId) {
      await scheduleImageCleanupIfUnreferenced(
        transaction,
        pending.imageObjectId
      )
    }
    return { kind: "rejected" as const, id: rejected.id }
  })
}
