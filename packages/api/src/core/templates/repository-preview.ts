import { randomUUID } from "node:crypto"
import sharp, { type Metadata } from "sharp"
import {
  createGitHubTemplateSourceAdapter,
  parseTemplateDescriptor,
} from "@workspace/registry/v1"
import { db, storageObjects } from "@workspace/database"
import { getAvatarStorage } from "../avatars/storage.js"

const MAX_BYTES = 5 * 1024 * 1024
const safePath = (path: string) => {
  if (!path || path.startsWith("/") || /^[A-Za-z]:/.test(path)) return false
  if (path.includes("\\") || path.includes("\0")) return false
  return path
    .split("/")
    .every((part) => part !== "" && part !== "." && part !== "..")
}

function validImageMetadata(metadata: Metadata) {
  if (!["png", "jpeg", "webp"].includes(metadata.format ?? "")) return false
  if ((metadata.pages ?? 1) !== 1 || !metadata.width || !metadata.height)
    return false
  if (metadata.width > 4096 || metadata.height > 4096) return false
  return metadata.width * metadata.height <= 16_000_000
}

function imageType(
  bytes: Uint8Array
): "image/png" | "image/jpeg" | "image/webp" | null {
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v))
    return "image/png"
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    return "image/jpeg"
  if (
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  )
    return "image/webp"
  return null
}

/** Fetch, validate, normalize and persist an optional image from one pinned GitHub archive. */
export async function storeRepositoryPreview(input: {
  owner: string
  repo: string
}): Promise<string | null> {
  let bytes: Uint8Array
  let sourceContentType: ReturnType<typeof imageType>
  try {
    const source = await createGitHubTemplateSourceAdapter().resolve({
      repository: `${input.owner}/${input.repo}`,
      ref: "main",
    })
    const manifestPath = source.entries.some(
      (item) => item.path === "ds-template.json" && item.type === "blob"
    )
      ? "ds-template.json"
      : "deesse-template.json"
    const raw = await source.readFile(manifestPath)
    const descriptor = parseTemplateDescriptor(
      JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw))
    )
    if (!descriptor.success || !descriptor.data.previewImage) return null
    const path = descriptor.data.previewImage
    if (!safePath(path)) return null
    const entry = source.entries.find(
      (item) =>
        item.path === path && item.type === "blob" && item.mode !== "120000"
    )
    if (!entry || !entry.size || entry.size > MAX_BYTES) return null
    bytes = await source.readFile(path)
    sourceContentType = imageType(bytes)
    if (bytes.byteLength > MAX_BYTES || !sourceContentType) return null
  } catch {
    // Repository previews are optional and cannot prevent source registration/publication.
    return null
  }

  let output: Buffer
  try {
    const image = sharp(bytes, {
      failOn: "warning",
      limitInputPixels: 16_000_000,
      pages: 1,
    })
    const metadata = await image.metadata()
    if (!validImageMetadata(metadata)) return null
    const detectedType =
      metadata.format === "jpeg" ? "image/jpeg" : `image/${metadata.format}`
    if (detectedType !== sourceContentType) return null
    output = await image.autoOrient().webp().toBuffer()
  } catch {
    return null
  }
  if (!output.length || output.length > MAX_BYTES) return null

  const id = randomUUID()
  const objectKey = `template-previews/${id}.webp`
  await getAvatarStorage().putObject({
    key: objectKey,
    body: output,
    contentLength: output.byteLength,
    contentType: "image/webp",
    ifNoneMatch: "*",
  })
  await db.insert(storageObjects).values({
    id,
    objectKey,
    state: "ready",
    contentType: "image/webp",
    byteSize: output.byteLength,
    verifiedAt: new Date(),
  })
  return id
}
