import { randomUUID } from "node:crypto"
import sharp from "sharp"
import {
  completeDesignSystemImageUpload,
  createDesignSystemImageUpload,
  findDesignSystemImageUpload,
  getDesignSystemImageObject,
  getDesignSystemItem,
  isGlobalAdmin,
} from "@workspace/database/queries/design-system"
import type { ObjectStorage } from "@workspace/storage"

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"])

export async function createDesignSystemPreviewUpload(input: {
  actorId: string
  itemId: string
  contentType: string
  byteSize: number
  storage: ObjectStorage
}) {
  if (!ACCEPTED_TYPES.has(input.contentType) || !Number.isInteger(input.byteSize) || input.byteSize < 1 || input.byteSize > MAX_IMAGE_BYTES) {
    throw new Error("DESIGN_SYSTEM_IMAGE_INVALID")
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
  if (upload.status === "forbidden") throw new Error("DESIGN_SYSTEM_FORBIDDEN")
  if (upload.status === "not-found") throw new Error("DESIGN_SYSTEM_NOT_FOUND")
  const uploadUrl = await input.storage.createUploadUrl({ key: stagedKey, contentType: input.contentType, expiresInSeconds: 300 })
  return { uploadId: upload.uploadId, objectId: upload.objectId, uploadUrl, requiredHeaders: { "Content-Type": input.contentType }, expiresAt: expiresAt.toISOString() }
}

export async function completeDesignSystemPreviewUpload(input: {
  actorId: string
  itemId: string
  uploadId: string
  objectId: string
  storage: ObjectStorage
}) {
  const upload = await findDesignSystemImageUpload({ uploadId: input.uploadId, itemId: input.itemId, actorId: input.actorId })
  if (!upload || upload.completedAt || upload.expiresAt.getTime() <= Date.now()) throw new Error("DESIGN_SYSTEM_IMAGE_NOT_FOUND")
  const metadata = await input.storage.headObject(upload.stagedKey)
  if (metadata.contentLength !== upload.expectedByteSize || metadata.contentType !== upload.expectedContentType || metadata.contentLength > MAX_IMAGE_BYTES) {
    throw new Error("DESIGN_SYSTEM_IMAGE_INVALID")
  }
  const source = await input.storage.getObject(upload.stagedKey)
  if (!source.body) throw new Error("DESIGN_SYSTEM_IMAGE_INVALID")
  const chunks: Buffer[] = []
  let byteLength = 0
  for await (const part of source.body) {
    const chunk = Buffer.isBuffer(part) ? part : Buffer.from(part)
    byteLength += chunk.length
    if (byteLength > MAX_IMAGE_BYTES) throw new Error("DESIGN_SYSTEM_IMAGE_INVALID")
    chunks.push(chunk)
  }
  const image = sharp(Buffer.concat(chunks), { failOn: "warning", limitInputPixels: 16_000_000, pages: 1 })
  const dimensions = await image.metadata()
  const formatType = dimensions.format === "jpeg" ? "image/jpeg" : dimensions.format === "png" ? "image/png" : dimensions.format === "webp" ? "image/webp" : null
  if (formatType !== upload.expectedContentType || (dimensions.pages ?? 1) !== 1 || !dimensions.width || !dimensions.height || dimensions.width > 4096 || dimensions.height > 4096 || dimensions.width * dimensions.height > 16_000_000) {
    throw new Error("DESIGN_SYSTEM_IMAGE_INVALID")
  }
  const normalized = await image.autoOrient().webp().toBuffer()
  if (!normalized.length || normalized.length > MAX_IMAGE_BYTES) throw new Error("DESIGN_SYSTEM_IMAGE_INVALID")
  if (upload.objectId !== input.objectId) throw new Error("DESIGN_SYSTEM_IMAGE_NOT_FOUND")
  await input.storage.putObject({ key: upload.objectKey, body: normalized, contentType: "image/webp", contentLength: normalized.length, ifNoneMatch: "*" })
  const result = await completeDesignSystemImageUpload({ uploadId: input.uploadId, itemId: input.itemId, actorId: input.actorId, objectId: input.objectId, byteSize: normalized.length, verifiedAt: new Date() })
  if (result.status === "forbidden") throw new Error("DESIGN_SYSTEM_FORBIDDEN")
  if (result.status !== "completed") throw new Error("DESIGN_SYSTEM_IMAGE_NOT_FOUND")
  try { await input.storage.deleteObject(upload.stagedKey) } catch { /* expired upload cleanup can retry */ }
  return { objectId: input.objectId }
}

export async function createDesignSystemPreviewLink(input: {
  actorId: string
  itemId: string
  expectedRevision: number
  storage: ObjectStorage
}) {
  if (!(await isGlobalAdmin(input.actorId))) throw new Error("DESIGN_SYSTEM_FORBIDDEN")
  const item = await getDesignSystemItem(input.itemId)
  if (!item?.draft || item.draft.revision !== input.expectedRevision || !item.draft.previewImageObjectId) throw new Error("DESIGN_SYSTEM_IMAGE_NOT_FOUND")
  const image = await getDesignSystemImageObject({ itemId: input.itemId, objectId: item.draft.previewImageObjectId })
  if (!image) throw new Error("DESIGN_SYSTEM_IMAGE_NOT_FOUND")
  return { previewUrl: await input.storage.createDownloadUrl({ key: image.key, expiresInSeconds: 120 }), expiresInSeconds: 120, revision: item.draft.revision, contentDigest: item.draft.contentDigest }
}
