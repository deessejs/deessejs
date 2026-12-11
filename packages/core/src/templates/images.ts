import { CoreInternalError } from "../errors/index.js"
import { randomUUID } from "node:crypto"
import sharp from "sharp"
import {
  resolveTemplateImageStorage,
  type TemplateImageStorage,
  type TemplateImageStorageProvider,
} from "./storage-port.js"
import {
  authorizeTemplateImageTarget,
  commitTemplateImageUpload,
  createTemplateImageObjectRow,
  createTemplateImageUploadRowOperation,
  deleteTemplateImageObjectRow,
  deleteTemplateImageUploadRow,
  detachSupersededTemplatePublicationImagesFromStorage,
  getTemplateImageObjectKey,
  getTemplateImageObjectKeyForCleanup,
  getTemplateImageUpload,
  listExpiredTemplateImageUploadRows,
  transitionPendingTemplatePublicationImageReference,
} from "./image-persistence.js"

export function hasActiveTemplateImageReferences(refs: {
  working: boolean
  currentPublication: boolean
  pendingPublication: boolean
}) {
  return refs.working || refs.currentPublication || refs.pendingPublication
}

const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ["image/jpeg", "image/png", "image/webp"] as const
const isType = (value: string): value is (typeof TYPES)[number] =>
  TYPES.some((type) => type === value)

function detectedContentType(format: string | undefined) {
  if (format === "jpeg") return "image/jpeg"
  if (format === "png") return "image/png"
  if (format === "webp") return "image/webp"
  return null
}

function dimensionsExceedPolicy(width?: number, height?: number) {
  if (!width || !height) return true
  return width > 4096 || height > 4096 || width * height > 16_000_000
}

async function authorize(templateId: string, userId: string) {
  return authorizeTemplateImageTarget(templateId, userId)
}

export async function createTemplateImageUpload(
  templateId: string,
  userId: string,
  contentType: string,
  byteSize: number,
  storage: TemplateImageStorageProvider
) {
  const template = await authorize(templateId, userId)
  if (
    !isType(contentType) ||
    !Number.isInteger(byteSize) ||
    byteSize < 1 ||
    byteSize > MAX_BYTES
  )
    throw new CoreInternalError("TEMPLATE_IMAGE_INVALID")
  const id = randomUUID()
  const stagedKey = `template-images/staging/${id}`
  const objectKey = `template-images/final/${id}.webp`
  const expiresAt = new Date(Date.now() + 300_000)
  const object = await createTemplateImageObjectRow({ objectKey, createdByUserId: userId })
  if (!object) throw new CoreInternalError("TEMPLATE_IMAGE_INVALID")
  const upload = await createTemplateImageUploadRowOperation({
      templateId,
      objectId: object.id,
      stagedKey,
      userId,
      organizationId: template.organizationId,
      expectedContentType: contentType,
      expectedByteSize: byteSize,
      expiresAt,
    })
  if (!upload) throw new CoreInternalError("TEMPLATE_IMAGE_INVALID")
  const resolvedStorage = resolveTemplateImageStorage(storage)
  const uploadUrl = await resolvedStorage.createUploadUrl({
    key: stagedKey,
    contentType,
    expiresInSeconds: 300,
  })
  return {
    uploadId: upload.id,
    uploadUrl,
    requiredHeaders: { "Content-Type": contentType },
    expiresAt: expiresAt.toISOString(),
  }
}

async function validateAndNormalizeUpload(
  storage: TemplateImageStorage,
  stagedKey: string,
  expectedByteSize: number,
  expectedContentType: string
) {
  const metadata = await storage.headObject(stagedKey)
  if (
    metadata.contentLength !== expectedByteSize ||
    metadata.contentType !== expectedContentType ||
    metadata.contentLength > MAX_BYTES
  )
    throw new CoreInternalError("TEMPLATE_IMAGE_INVALID")
  const source = await storage.getObject(stagedKey)
  if (!source.body) throw new CoreInternalError("TEMPLATE_IMAGE_INVALID")
  const chunks: Buffer[] = []
  let size = 0
  for await (const part of source.body) {
    const chunk = Buffer.isBuffer(part) ? part : Buffer.from(part)
    size += chunk.length
    if (size > MAX_BYTES) throw new CoreInternalError("TEMPLATE_IMAGE_INVALID")
    chunks.push(chunk)
  }
  const image = sharp(Buffer.concat(chunks), {
    failOn: "warning",
    limitInputPixels: 16_000_000,
    pages: 1,
  })
  const meta = await image.metadata()
  const actualType = detectedContentType(meta.format)
  const invalidDimensions = dimensionsExceedPolicy(meta.width, meta.height)
  if (
    actualType !== expectedContentType ||
    (meta.pages ?? 1) !== 1 ||
    invalidDimensions
  )
    throw new CoreInternalError("TEMPLATE_IMAGE_INVALID")
  const output = await image.autoOrient().webp().toBuffer()
  if (!output.length || output.length > MAX_BYTES)
    throw new CoreInternalError("TEMPLATE_IMAGE_INVALID")
  return output
}

export async function completeTemplateImageUpload(
  templateId: string,
  userId: string,
  uploadId: string,
  storage: TemplateImageStorageProvider
) {
  await authorize(templateId, userId)
  const upload = await getTemplateImageUpload({ uploadId, templateId, userId })
  if (!upload || upload.expiresAt.getTime() < Date.now())
    throw new CoreInternalError("TEMPLATE_IMAGE_NOT_FOUND")
  const resolvedStorage = resolveTemplateImageStorage(storage)
  const output = await validateAndNormalizeUpload(
    resolvedStorage,
    upload.stagedKey,
    upload.expectedByteSize,
    upload.expectedContentType
  )
  const object = await getTemplateImageObjectKey(upload.objectId)
  if (!object) throw new CoreInternalError("TEMPLATE_IMAGE_NOT_FOUND")
  await resolvedStorage.putObject({
    key: object.key,
    body: output,
    contentType: "image/webp",
    contentLength: output.length,
  })
  await commitTemplateImageUpload({
    templateId,
    uploadId: upload.id,
    objectId: upload.objectId,
    byteSize: output.length,
    verifiedAt: new Date(),
  })
  try {
    await resolvedStorage.deleteObject(upload.stagedKey)
  } catch {
    /* expired staging cleanup handles retry */
  }
  return { imageObjectId: upload.objectId }
}

export async function detachSupersededPublicationImageReferences(templateId: string) {
  return detachSupersededTemplatePublicationImagesFromStorage(templateId)
}

export async function transitionPendingPublicationImageReference(
  publicationId: string,
  reviewStatus: "rejected" | "withdrawn",
  metadata: {
    reviewedBy?: string
    reviewedAt?: Date
    reviewReason?: string
  } = {}
) {
  return transitionPendingTemplatePublicationImageReference({
    publicationId,
    reviewStatus,
    metadata,
  })
}

export async function cleanupTemplateImageUploads(
  storage: TemplateImageStorageProvider
) {
  const expired = await listExpiredTemplateImageUploadRows(new Date(), 100)
  let cleaned = 0
  for (const upload of expired) {
    try {
      const object = await getTemplateImageObjectKeyForCleanup(upload.objectId)
      const resolvedStorage = resolveTemplateImageStorage(storage)
      await resolvedStorage.deleteObject(upload.stagedKey)
      if (object) await resolvedStorage.deleteObject(object.key)
      await deleteTemplateImageUploadRow(upload.id)
      await deleteTemplateImageObjectRow(upload.objectId)
      cleaned += 1
    } catch {
      // Keep the row so the next cleanup run can retry the object deletion.
    }
  }
  return { cleaned, count: expired.length }
}
