import {
  findOfficialTemplateImage,
  findOrganizationTemplateImage,
  findPendingTemplateImage,
  findPendingTemplatePreview,
  findPublishedTemplateImage,
  findPublishedTemplatePreviewImage,
  findRepositoryPreviewImage,
} from "@workspace/database/queries/image-access"

export async function resolveTemplateImageAccess(
  objectId: string,
  viewerId?: string
): Promise<{ objectKey: string; isPublic: boolean } | null> {
  const official = await findOfficialTemplateImage(objectId)
  if (official) return { objectKey: official.objectKey, isPublic: true }

  const repositoryPreview = await findRepositoryPreviewImage(objectId)
  if (repositoryPreview)
    return { objectKey: repositoryPreview.objectKey, isPublic: true }

  const publishedPreview = await findPublishedTemplatePreviewImage(objectId)
  if (publishedPreview)
    return { objectKey: publishedPreview.objectKey, isPublic: true }

  const published = await findPublishedTemplateImage(objectId)
  if (published) return { objectKey: published.objectKey, isPublic: true }
  if (!viewerId) return null

  const previewReview = await findPendingTemplatePreview({
    objectId,
    viewerId,
  })
  if (previewReview?.viewerRole === "admin")
    return { objectKey: previewReview.objectKey, isPublic: false }

  const review = await findPendingTemplateImage({ objectId, viewerId })
  if (review?.viewerRole === "admin") return { objectKey: review.objectKey, isPublic: false }

  const working = await findOrganizationTemplateImage({ objectId, viewerId })
  return working ? { objectKey: working.objectKey, isPublic: false } : null
}
