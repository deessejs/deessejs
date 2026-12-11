import { deleteAvatarObjectRow, deleteAvatarStorageObject as deleteAvatarStorageObjectRow, findAvatarObjectKey, findAvatarStorageObject, findAvatarUpload as findAvatarUploadRow, insertAvatarObject, insertAvatarUpload } from "@workspace/database/queries/avatars/uploads"
import { deleteAvatarUploadRow, listExpiredAvatarObjects as listExpiredAvatarObjectsRows, listExpiredAvatarUploads as listExpiredAvatarUploadsRows, markAvatarObjectForCleanupNow, markAvatarUploadForCleanup } from "@workspace/database/queries/avatars/cleanup"
import { findOrganizationAvatar as findOrganizationAvatarRow, findUserAvatar as findUserAvatarRow, withAvatarPromotionTransaction, removeOrganizationAvatarReference, removeUserAvatarReference } from "@workspace/database/queries/avatars/references"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { createAvatarAccessDeniedError, createAvatarUploadNotFoundError } from "../errors/index.js"

export interface AvatarUpload {
  id: string
  objectId: string
  stagedKey: string
  expectedContentType: string
  expectedByteSize: number
  state: string
  expiresAt: Date
  cleanupAfter: Date
}

export async function createAvatarObject(input: { objectKey: string; createdByUserId: string; cleanupAfter: Date }): Promise<{ id: string } | null> { return insertAvatarObject(input) }
export async function createAvatarUploadRow(input: { objectId: string; stagedKey: string; userId: string; organizationId: string | null; expectedContentType: string; expectedByteSize: number; expiresAt: Date; cleanupAfter: Date }): Promise<{ id: string } | null> { return insertAvatarUpload(input) }
export async function deleteAvatarStorageObject(objectId: string): Promise<void> { return deleteAvatarStorageObjectRow(objectId) }
export async function markAvatarUploadForCleanupRow(input: { uploadId: string; objectId: string; cleanupAfter: Date }): Promise<void> { return markAvatarUploadForCleanup(input) }
export async function getAvatarStorageObject(objectId: string): Promise<{ id: string; objectKey: string } | null> { return findAvatarStorageObject(objectId) }
export async function deleteAvatarObject(objectId: string): Promise<void> { return deleteAvatarObjectRow(objectId) }
export async function getAvatarUpload(input: { uploadId: string; userId: string; organizationId: string | null; pendingOnly: boolean }): Promise<AvatarUpload | null> { return findAvatarUploadRow(input) }
export async function getAvatarObjectKey(objectId: string): Promise<{ objectKey: string } | null> { return findAvatarObjectKey(objectId) }
export async function promoteAvatarUpload(input: { target: { kind: "user"; userId: string } | { kind: "organization"; organizationId: string; userId: string }; uploadId: string; objectId: string; byteSize: number; verifiedAt: Date }): Promise<void> {
  return withAvatarPromotionTransaction(async (transaction) => {
    if (!(await transaction.lockPendingUpload(input.uploadId))) throw createAvatarUploadNotFoundError()
    if (input.target.kind === "organization") {
      const role = await transaction.lockOrganizationRole(input.target.userId, input.target.organizationId)
      if (!role || !hasManagingRole(role)) throw createAvatarAccessDeniedError()
    }
    await transaction.promote({
      target: input.target.kind === "user"
        ? { kind: "user", userId: input.target.userId }
        : { kind: "organization", organizationId: input.target.organizationId },
      uploadId: input.uploadId,
      objectId: input.objectId,
      byteSize: input.byteSize,
      verifiedAt: input.verifiedAt,
    })
  })
}
export async function getUserAvatarReference(userId: string): Promise<{ objectId: string } | null> { return findUserAvatarRow(userId) }
export async function getOrganizationAvatarReference(organizationId: string): Promise<{ objectId: string } | null> { return findOrganizationAvatarRow(organizationId) }
export async function removeUserAvatarReferenceFromDatabase(userId: string): Promise<void> { return removeUserAvatarReference(userId) }
export async function removeOrganizationAvatarReferenceFromDatabase(organizationId: string): Promise<void> { return removeOrganizationAvatarReference(organizationId) }
export async function listExpiredAvatarUploads(now: Date, limit: number): Promise<Array<{ id: string; objectId: string; stagedKey: string; state: string }>> { return listExpiredAvatarUploadsRows(now, limit) }
export async function deleteAvatarUpload(uploadId: string): Promise<void> { return deleteAvatarUploadRow(uploadId) }
export async function markAvatarObjectForCleanup(objectId: string, now: Date): Promise<void> { return markAvatarObjectForCleanupNow(objectId, now) }
export async function listExpiredAvatarObjects(now: Date, limit: number): Promise<Array<{ id: string; objectKey: string }>> { return listExpiredAvatarObjectsRows(now, limit) }
