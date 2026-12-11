import { CoreInternalError } from "../errors/index.js"
import { completeTemplateImageUpload as completeTemplateImageUploadRow, createTemplateImageObject, createTemplateImageUpload as createTemplateImageUploadRow, deleteTemplateImageStorageObject, deleteTemplateImageUpload, detachSupersededTemplatePublicationImages, findTemplateImageMemberRole, findTemplateImageObjectKey, findTemplateImagePlatformRole, findTemplateImageTarget, findTemplateImageUpload, listExpiredTemplateImageUploads, transitionPendingTemplatePublicationImage } from "@workspace/database/queries/template/images"
import { hasManagingRole } from "@workspace/auth/organization/roles"

export interface TemplateImageUpload {
  id: string
  objectId: string
  stagedKey: string
  expectedContentType: string
  expectedByteSize: number
  expiresAt: Date
}

export async function authorizeTemplateImageTarget(templateId: string, userId: string): Promise<{
  id: string
  ownerType: "platform" | "organization"
  organizationId: string | null
  imageObjectId: string | null
}> {
  const template = await findTemplateImageTarget(templateId)
  if (!template) throw new CoreInternalError("TEMPLATE_IMAGE_NOT_FOUND")
  const actor = await findTemplateImagePlatformRole(userId)
  if (template.ownerType === "platform") {
    if (actor?.role !== "admin") throw new CoreInternalError("TEMPLATE_IMAGE_FORBIDDEN")
  } else {
    if (!template.organizationId) throw new CoreInternalError("TEMPLATE_IMAGE_FORBIDDEN")
    const membership = await findTemplateImageMemberRole({ organizationId: template.organizationId, userId })
    if (!membership || !hasManagingRole(membership.role)) throw new CoreInternalError("TEMPLATE_IMAGE_FORBIDDEN")
  }
  return template
}

export async function createTemplateImageObjectRow(input: { objectKey: string; createdByUserId: string }): Promise<{ id: string } | null> { return createTemplateImageObject(input) }
export async function createTemplateImageUploadRowOperation(input: { templateId: string; objectId: string; stagedKey: string; userId: string; organizationId: string | null; expectedContentType: string; expectedByteSize: number; expiresAt: Date }): Promise<{ id: string } | null> { return createTemplateImageUploadRow(input) }
export async function getTemplateImageUpload(input: { uploadId: string; templateId: string; userId: string }): Promise<TemplateImageUpload | null> { return findTemplateImageUpload(input) }
export async function getTemplateImageObjectKey(objectId: string): Promise<{ key: string } | null> { return findTemplateImageObjectKey(objectId) }
export async function commitTemplateImageUpload(input: { templateId: string; uploadId: string; objectId: string; byteSize: number; verifiedAt: Date }): Promise<void> { return completeTemplateImageUploadRow(input) }
export async function detachSupersededTemplatePublicationImagesFromStorage(templateId: string): Promise<void> { return detachSupersededTemplatePublicationImages(templateId) }
export async function transitionPendingTemplatePublicationImageReference(input: { publicationId: string; reviewStatus: "rejected" | "withdrawn"; metadata?: { reviewedBy?: string; reviewedAt?: Date; reviewReason?: string } }): Promise<{ id: string } | null> { return transitionPendingTemplatePublicationImage(input) }
export async function listExpiredTemplateImageUploadRows(now: Date, limit: number): Promise<Array<{ id: string; objectId: string; stagedKey: string }>> { return listExpiredTemplateImageUploads(now, limit) }
export async function getTemplateImageObjectKeyForCleanup(objectId: string): Promise<{ key: string } | null> { return findTemplateImageObjectKey(objectId) }
export async function deleteTemplateImageUploadRow(uploadId: string): Promise<void> { return deleteTemplateImageUpload(uploadId) }
export async function deleteTemplateImageObjectRow(objectId: string): Promise<void> { return deleteTemplateImageStorageObject(objectId) }
