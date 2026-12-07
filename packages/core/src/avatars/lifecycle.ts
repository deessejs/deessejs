import { randomUUID } from "node:crypto"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import {
  createAvatarObject,
  createAvatarUploadRow,
  deleteAvatarObject,
  deleteAvatarStorageObject,
  deleteAvatarUpload,
  getAvatarObjectKey,
  getAvatarStorageObject,
  getAvatarUpload,
  getOrganizationAvatarReference,
  getUserAvatarReference,
  listExpiredAvatarObjects,
  listExpiredAvatarUploads,
  markAvatarObjectForCleanup,
  markAvatarUploadForCleanupRow,
  promoteAvatarUpload,
  removeOrganizationAvatarReferenceFromDatabase,
  removeUserAvatarReferenceFromDatabase,
} from "./persistence.js"
import {
  AVATAR_INPUT_TYPES,
  AVATAR_MAX_BYTES,
  normalizeAvatar,
} from "./image.js"
import {
  resolveAvatarStorage,
  type AvatarStoragePort,
  type AvatarStorageProvider,
} from "./storage-port.js"

const UPLOAD_EXPIRY_SECONDS = 300
const CLEANUP_RETENTION_MS = 24 * 60 * 60 * 1000
const CLEANUP_BATCH_SIZE = 100
const CLEANUP_MAX_BATCHES = 10

type AvatarTarget =
  | { kind: "user"; userId: string }
  | { kind: "organization"; organizationId: string; userId: string }

const isInputType = (
  value: string
): value is (typeof AVATAR_INPUT_TYPES)[number] =>
  AVATAR_INPUT_TYPES.some((type) => type === value)

export async function createAvatarUpload(
  target: AvatarTarget,
  contentType: string,
  byteSize: number,
  storage: AvatarStorageProvider
) {
  if (
    !isInputType(contentType) ||
    !Number.isInteger(byteSize) ||
    byteSize < 1 ||
    byteSize > AVATAR_MAX_BYTES
  ) {
    throw new Error("AVATAR_UPLOAD_INVALID")
  }

  const resolvedStorage = resolveAvatarStorage(storage)
  const id = randomUUID()
  const stagedKey = `avatars/staging/${id}`
  const objectKey = `avatars/final/${id}.webp`
  const now = new Date()
  const expiresAt = new Date(now.getTime() + UPLOAD_EXPIRY_SECONDS * 1000)
  const cleanupAfter = new Date(now.getTime() + CLEANUP_RETENTION_MS)
  const object = await createAvatarObject({ objectKey, createdByUserId: target.userId, cleanupAfter })

  if (!object) throw new Error("Could not create avatar upload.")

  const upload = await createAvatarUploadRow({
    objectId: object.id,
    stagedKey,
    userId: target.userId,
    organizationId: target.kind === "organization" ? target.organizationId : null,
    expectedContentType: contentType,
    expectedByteSize: byteSize,
    expiresAt,
    cleanupAfter,
  })

  if (!upload) throw new Error("Could not create avatar upload.")

  try {
    const uploadUrl = await resolvedStorage.createUploadUrl({
      key: stagedKey,
      contentType,
      expiresInSeconds: UPLOAD_EXPIRY_SECONDS,
    })
    return {
      uploadId: upload.id,
      uploadUrl,
      requiredHeaders: { "Content-Type": contentType },
      expiresAt: expiresAt.toISOString(),
    }
  } catch (error) {
    await deleteAvatarStorageObject(object.id)
    throw error
  }
}

async function readBoundedObject(
  storage: AvatarStoragePort,
  key: string
): Promise<Buffer> {
  const object = await storage.getObject(key)
  if (!object.body) throw new Error("Avatar upload is missing.")
  if (
    object.contentLength !== undefined &&
    object.contentLength > AVATAR_MAX_BYTES
  ) {
    throw new Error("AVATAR_UPLOAD_INVALID")
  }

  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of object.body) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += bytes.byteLength
    if (size > AVATAR_MAX_BYTES) throw new Error("AVATAR_UPLOAD_INVALID")
    chunks.push(bytes)
  }
  return Buffer.concat(chunks, size)
}

async function discardUpload(
  storage: AvatarStorageProvider,
  uploadId: string,
  objectId: string,
  stagedKey: string
) {
  const now = new Date()
  await markAvatarUploadForCleanupRow({ uploadId, objectId, cleanupAfter: now })
  await deleteStaged(storage, stagedKey)
}

async function deleteStaged(storage: AvatarStorageProvider, key: string) {
  try {
    await resolveAvatarStorage(storage).deleteObject(key)
    return true
  } catch {
    return false
  }
}

async function removeObject(
  storage: AvatarStorageProvider,
  objectId: string
) {
  const object = await getAvatarStorageObject(objectId)
  if (!object) return

  try {
    await resolveAvatarStorage(storage).deleteObject(object.objectKey)
    await deleteAvatarObject(object.id)
  } catch {
    // Keep the delete_pending row so the cleanup request can retry it.
  }
}

export async function completeAvatarUpload(
  target: AvatarTarget,
  uploadId: string,
  storage: AvatarStorageProvider
) {
  const upload = await getAvatarUpload({
    uploadId,
    userId: target.userId,
    organizationId: target.kind === "organization" ? target.organizationId : null,
    pendingOnly: true,
  })
  if (!upload) throw new Error("AVATAR_UPLOAD_NOT_FOUND")

  const resolvedStorage = resolveAvatarStorage(storage)
  try {
    const metadata = await resolvedStorage.headObject(upload.stagedKey)
    if (
      metadata.contentLength !== upload.expectedByteSize ||
      metadata.contentType !== upload.expectedContentType ||
      Date.now() > upload.expiresAt.getTime()
    ) {
      throw new Error("AVATAR_UPLOAD_INVALID")
    }

    const input = await readBoundedObject(resolvedStorage, upload.stagedKey)
    if (input.byteLength !== upload.expectedByteSize) {
      throw new Error("AVATAR_UPLOAD_INVALID")
    }
    const normalized = await normalizeAvatar(input, upload.expectedContentType)
    const targetObject = await getAvatarObjectKey(upload.objectId)
    if (!targetObject) throw new Error("AVATAR_UPLOAD_NOT_FOUND")
    await resolvedStorage.putObject({
      key: targetObject.objectKey,
      body: normalized,
      contentLength: normalized.byteLength,
      contentType: "image/webp",
    })

    await promoteAvatarUpload({
      target,
      uploadId: upload.id,
      objectId: upload.objectId,
      byteSize: normalized.byteLength,
      verifiedAt: new Date(),
      isManagingRole: hasManagingRole,
    })

    return { objectId: upload.objectId }
  } catch (error) {
    if (error instanceof Error && error.message === "AVATAR_UPLOAD_NOT_FOUND")
      throw error
    await discardUpload(storage, upload.id, upload.objectId, upload.stagedKey)
    if (error instanceof Error && error.message === "AVATAR_UPLOAD_INVALID")
      throw error
    throw error
  }
}

export async function getUserAvatar(userId: string) {
  const avatar = await getUserAvatarReference(userId)
  return { objectId: avatar?.objectId ?? null }
}

export async function getOrganizationAvatar(organizationId: string) {
  const avatar = await getOrganizationAvatarReference(organizationId)
  return { objectId: avatar?.objectId ?? null }
}

export async function removeUserAvatar(userId: string) {
  await removeUserAvatarReferenceFromDatabase(userId)
  return { success: true as const }
}

export async function removeOrganizationAvatar(organizationId: string) {
  await removeOrganizationAvatarReferenceFromDatabase(organizationId)
  return { success: true as const }
}

async function cleanupExpiredUploadBatch(
  storage: AvatarStorageProvider,
  now: Date
) {
  const expiredUploads = await listExpiredAvatarUploads(now, CLEANUP_BATCH_SIZE)
  let cleaned = 0

  for (const upload of expiredUploads) {
    if (!(await deleteStaged(storage, upload.stagedKey))) continue
    if (upload.state === "pending") {
      const object = await getAvatarObjectKey(upload.objectId)
      if (object) {
        try {
          await resolveAvatarStorage(storage).deleteObject(object.objectKey)
          await deleteAvatarObject(upload.objectId)
        } catch {
          await markAvatarObjectForCleanup(upload.objectId, now)
          continue
        }
      }
    }
    await deleteAvatarUpload(upload.id)
    cleaned += 1
  }
  return { cleaned, count: expiredUploads.length }
}

async function cleanupExpiredObjectBatch(
  storage: AvatarStorageProvider,
  now: Date
) {
  const expiredObjects = await listExpiredAvatarObjects(now, CLEANUP_BATCH_SIZE)
  for (const object of expiredObjects) {
    await removeObject(storage, object.id)
  }
  return { count: expiredObjects.length }
}

export async function cleanupAvatars(storage: AvatarStorageProvider) {
  const now = new Date()
  let cleaned = 0

  // Delete successful rows as we go so each next page advances without offsets.
  // The page and iteration caps keep a single cron request bounded while allowing
  // subsequent daily runs to continue draining a larger backlog.
  for (let batch = 0; batch < CLEANUP_MAX_BATCHES; batch += 1) {
    const result = await cleanupExpiredUploadBatch(storage, now)
    cleaned += result.cleaned
    if (result.count < CLEANUP_BATCH_SIZE) break
  }
  for (let batch = 0; batch < CLEANUP_MAX_BATCHES; batch += 1) {
    const result = await cleanupExpiredObjectBatch(storage, now)
    cleaned += result.count
    if (result.count < CLEANUP_BATCH_SIZE) break
  }
  return { cleaned }
}
