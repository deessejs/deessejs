import {
  deleteAvatarObjectRow,
  deleteAvatarStorageObject as deleteAvatarStorageObjectRow,
  deleteAvatarUploadRow,
  findAvatarObjectKey,
  findAvatarStorageObject,
  findAvatarUpload as findAvatarUploadRow,
  findOrganizationAvatar as findOrganizationAvatarRow,
  findUserAvatar as findUserAvatarRow,
  insertAvatarObject,
  insertAvatarUpload,
  listExpiredAvatarObjects as listExpiredAvatarObjectsRows,
  listExpiredAvatarUploads as listExpiredAvatarUploadsRows,
  markAvatarObjectForCleanupNow,
  markAvatarUploadForCleanup,
  promoteAvatarUpload as promoteAvatarUploadRow,
  removeOrganizationAvatarReference,
  removeUserAvatarReference,
} from "@workspace/database/queries/avatars"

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
export async function promoteAvatarUpload(input: { target: { kind: "user"; userId: string } | { kind: "organization"; organizationId: string; userId: string }; uploadId: string; objectId: string; byteSize: number; verifiedAt: Date; isManagingRole(role: string): boolean }): Promise<void> { return promoteAvatarUploadRow(input) }
export async function getUserAvatarReference(userId: string): Promise<{ objectId: string } | null> { return findUserAvatarRow(userId) }
export async function getOrganizationAvatarReference(organizationId: string): Promise<{ objectId: string } | null> { return findOrganizationAvatarRow(organizationId) }
export async function removeUserAvatarReferenceFromDatabase(userId: string): Promise<void> { return removeUserAvatarReference(userId) }
export async function removeOrganizationAvatarReferenceFromDatabase(organizationId: string): Promise<void> { return removeOrganizationAvatarReference(organizationId) }
export async function listExpiredAvatarUploads(now: Date, limit: number): Promise<Array<{ id: string; objectId: string; stagedKey: string; state: string }>> { return listExpiredAvatarUploadsRows(now, limit) }
export async function deleteAvatarUpload(uploadId: string): Promise<void> { return deleteAvatarUploadRow(uploadId) }
export async function markAvatarObjectForCleanup(objectId: string, now: Date): Promise<void> { return markAvatarObjectForCleanupNow(objectId, now) }
export async function listExpiredAvatarObjects(now: Date, limit: number): Promise<Array<{ id: string; objectKey: string }>> { return listExpiredAvatarObjectsRows(now, limit) }
