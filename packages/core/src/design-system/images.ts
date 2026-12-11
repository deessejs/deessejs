import { randomUUID } from "node:crypto"
import sharp from "sharp"
import {
  beginDesignSystemImageUploadCompletion,
  completeDesignSystemImageUpload,
  claimExpiredDesignSystemImageUploads,
  createDesignSystemImageUpload,
  deleteExpiredDesignSystemImageUpload,
  getDesignSystemImageObject,
  getDesignSystemItem,
  isGlobalAdmin,
  markCompletedDesignSystemImageStageDeleted,
  markDesignSystemImageStageDeletedByCleanup,
  releaseDesignSystemImageUploadCompletion,
} from "@workspace/database/queries/design-system/items"
import type { ObjectStorage } from "@workspace/storage"
import {
  createFailureDescriptor,
  DesignSystemAccessDeniedError,
  DesignSystemInputInvalidError,
  DesignSystemNotFoundError,
} from "../errors/index.js"

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"])

function designSystemImageError(
  kind: "forbidden" | "not-found" | "invalid",
): Error {
  const failure = createFailureDescriptor({
    id: `design-system.${kind}`,
    category: kind === "forbidden" ? "forbidden" : kind === "not-found" ? "not-found" : "bad-request",
    safeMessage: kind === "invalid" ? "DESIGN_SYSTEM_IMAGE_INVALID" : "",
  })
  const fields = { failure, domain: "domain" as const, family: "design-system" as const }
  if (kind === "forbidden") return DesignSystemAccessDeniedError({ ...fields, code: "DESIGN_SYSTEM_ACCESS_DENIED" })
  if (kind === "not-found") return DesignSystemNotFoundError({ ...fields, code: "DESIGN_SYSTEM_NOT_FOUND" })
  return DesignSystemInputInvalidError({ ...fields, code: "DESIGN_SYSTEM_INPUT_INVALID" })
}

type UploadRow = Extract<
  Awaited<ReturnType<typeof beginDesignSystemImageUploadCompletion>>,
  { status: "claimed" }
>["upload"]

async function readUploadBytes(storage: ObjectStorage, key: string) {
  const result = await storage.getObject(key)
  if (!result.body) throw designSystemImageError("invalid")
  const chunks: Buffer[] = []
  let length = 0
  for await (const part of result.body) {
    const chunk = Buffer.isBuffer(part) ? part : Buffer.from(part)
    length += chunk.length
    if (length > MAX_IMAGE_BYTES) throw designSystemImageError("invalid")
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

function detectedImageType(format: string | undefined) {
  if (format === "jpeg") return "image/jpeg"
  if (format === "png") return "image/png"
  if (format === "webp") return "image/webp"
  return null
}

function validImageDimensions(input: {
  width?: number | undefined
  height?: number | undefined
  pages?: number | undefined
}) {
  const { width, height, pages } = input
  const hasDimensions = Boolean(width && height)
  const fitsBounds = Boolean(width && height && width <= 4096 && height <= 4096)
  const fitsPixelLimit = Boolean(
    width && height && width * height <= 16_000_000
  )
  const isSingleFrame = (pages ?? 1) === 1
  return hasDimensions && fitsBounds && fitsPixelLimit && isSingleFrame
}

async function normalizePreviewImage(
  storage: ObjectStorage,
  upload: UploadRow
) {
  const metadata = await storage.headObject(upload.stagedKey)
  if (
    metadata.contentLength !== upload.expectedByteSize ||
    metadata.contentType !== upload.expectedContentType ||
    metadata.contentLength > MAX_IMAGE_BYTES
  ) {
    throw designSystemImageError("invalid")
  }
  const image = sharp(await readUploadBytes(storage, upload.stagedKey), {
    failOn: "warning",
    limitInputPixels: 16_000_000,
    pages: 1,
  })
  const dimensions = await image.metadata()
  if (
    detectedImageType(dimensions.format) !== upload.expectedContentType ||
    !validImageDimensions(dimensions)
  ) {
    throw designSystemImageError("invalid")
  }
  const normalized = await image.autoOrient().webp().toBuffer()
  if (normalized.length < 1 || normalized.length > MAX_IMAGE_BYTES)
    throw designSystemImageError("invalid")
  return normalized
}

async function removeObject(storage: ObjectStorage, key: string) {
  try {
    await storage.deleteObject(key)
    return true
  } catch {
    return false
  }
}

/** Delete expired, incomplete uploads in bounded retryable batches. */
export async function cleanupExpiredDesignSystemPreviewUploads(input: {
  storage: ObjectStorage
  limit?: number
}): Promise<{ deleted: number }> {
  const now = new Date()
  const uploads = await claimExpiredDesignSystemImageUploads({
    now,
    retryBefore: new Date(now.getTime() - 60 * 60 * 1000),
    limit: input.limit ?? 50,
  })
  let deleted = 0
  for (const upload of uploads) {
    try {
      if (upload.cleanupType === "staged") {
        const stageDeleted = await removeObject(input.storage, upload.stagedKey)
        if (stageDeleted) {
          await markDesignSystemImageStageDeletedByCleanup({
            id: upload.id,
            claimedAt: upload.claimedAt,
            deletedAt: now,
          })
        }
        continue
      }
      await input.storage.deleteObject(upload.stagedKey)
      await input.storage.deleteObject(upload.objectKey)
      if (
        await deleteExpiredDesignSystemImageUpload({
          id: upload.id,
          now,
          claimedAt: upload.claimedAt,
        })
      ) {
        deleted += 1
      }
    } catch {
      // Keep the database record so the next cleanup run can retry both deletes.
    }
  }
  return { deleted }
}

export async function createDesignSystemPreviewUpload(input: {
  actorId: string
  itemId: string
  contentType: string
  byteSize: number
  storage: ObjectStorage
}) {
  if (
    !ACCEPTED_TYPES.has(input.contentType) ||
    !Number.isInteger(input.byteSize) ||
    input.byteSize < 1 ||
    input.byteSize > MAX_IMAGE_BYTES
  ) {
    throw designSystemImageError("invalid")
  }
  const nonce = randomUUID()
  const stagedKey = `design-system/staging/${nonce}`
  const objectKey = `design-system/private/${nonce}.webp`
  const expiresAt = new Date(Date.now() + 300_000)
  const upload = await createDesignSystemImageUpload({
    actorId: input.actorId,
    requiredRole: "admin",
    itemId: input.itemId,
    objectKey,
    stagedKey,
    expectedContentType: input.contentType,
    expectedByteSize: input.byteSize,
    expiresAt,
  })
  if (upload.status === "forbidden") throw designSystemImageError("forbidden")
  if (upload.status === "not-found") throw designSystemImageError("not-found")
  const uploadUrl = await input.storage.createUploadUrl({
    key: stagedKey,
    contentType: input.contentType,
    expiresInSeconds: 300,
  })
  return {
    uploadId: upload.uploadId,
    objectId: upload.objectId,
    uploadUrl,
    requiredHeaders: { "Content-Type": input.contentType },
    expiresAt: expiresAt.toISOString(),
  }
}

export async function completeDesignSystemPreviewUpload(input: {
  actorId: string
  itemId: string
  uploadId: string
  objectId: string
  storage: ObjectStorage
}) {
  const now = new Date()
  const completion = await beginDesignSystemImageUploadCompletion({
    uploadId: input.uploadId,
    itemId: input.itemId,
    actorId: input.actorId,
    now,
    retryBefore: new Date(now.getTime() - 60 * 60 * 1000),
  })
  if (completion.status === "forbidden")
    throw designSystemImageError("forbidden")
  if (completion.status !== "claimed")
    throw designSystemImageError("not-found")
  const { upload, claimedAt } = completion
  if (upload.objectId !== input.objectId) {
    await releaseDesignSystemImageUploadCompletion({
      uploadId: input.uploadId,
      claimedAt,
    })
    throw designSystemImageError("not-found")
  }
  let normalizedUploaded = false
  let completed = false
  try {
    const normalized = await normalizePreviewImage(input.storage, upload)
    await input.storage.putObject({
      key: upload.objectKey,
      body: normalized,
      contentType: "image/webp",
      contentLength: normalized.length,
      ifNoneMatch: "*",
    })
    normalizedUploaded = true
    const result = await completeDesignSystemImageUpload({
      uploadId: input.uploadId,
      itemId: input.itemId,
      actorId: input.actorId,
      objectId: input.objectId,
      byteSize: normalized.length,
      verifiedAt: new Date(),
      claimedAt,
    })
    if (result.status === "forbidden")
      throw designSystemImageError("forbidden")
    if (result.status !== "completed")
      throw designSystemImageError("not-found")
    completed = true
    if (await removeObject(input.storage, upload.stagedKey)) {
      await markCompletedDesignSystemImageStageDeleted({
        uploadId: input.uploadId,
        claimedAt,
        deletedAt: new Date(),
      })
    } else {
      await releaseDesignSystemImageUploadCompletion({
        uploadId: input.uploadId,
        claimedAt,
      })
    }
    return { objectId: input.objectId }
  } catch (error) {
    if (normalizedUploaded && !completed)
      await removeObject(input.storage, upload.objectKey)
    await releaseDesignSystemImageUploadCompletion({
      uploadId: input.uploadId,
      claimedAt,
    })
    throw error
  }
}

export async function createDesignSystemPreviewLink(input: {
  actorId: string
  itemId: string
  expectedRevision: number
  storage: ObjectStorage
}) {
  if (!(await isGlobalAdmin(input.actorId)))
    throw designSystemImageError("forbidden")
  const item = await getDesignSystemItem(input.itemId)
  if (
    !item?.draft ||
    item.draft.revision !== input.expectedRevision ||
    !item.draft.previewImageObjectId
  )
    throw designSystemImageError("not-found")
  const image = await getDesignSystemImageObject({
    itemId: input.itemId,
    objectId: item.draft.previewImageObjectId,
  })
  if (!image) throw designSystemImageError("not-found")
  return {
    previewUrl: await input.storage.createDownloadUrl({
      key: image.key,
      expiresInSeconds: 120,
    }),
    expiresInSeconds: 120,
    revision: item.draft.revision,
    contentDigest: item.draft.contentDigest,
  }
}
