import { CoreInternalError } from "../errors/index.js"
import { createHash } from "node:crypto"
import { Readable } from "node:stream"
import {
  inspectManagedReleaseArchive,
  MAX_MANAGED_ARCHIVE_BYTES,
} from "@workspace/registry/v1"
import {
  finalizeManagedReleaseUpload,
  type ManagedReleaseUpload,
} from "./persistence.js"

export class ManagedReleaseArchiveValidationError extends Error {
  constructor(readonly reason: "digest" | "descriptor") { super(reason) }
}

type ReleaseObjectStore = {
  getObject(key: string): Promise<{ body: Readable | undefined }>
  putObject(input: {
    key: string
    body: Uint8Array
    contentLength: number
    contentType: string
    ifNoneMatch: "*"
  }): Promise<unknown>
  deleteObject(key: string): Promise<unknown>
}

async function readArchive(body: Readable | undefined): Promise<Uint8Array> {
  if (!body) throw new CoreInternalError("The uploaded archive is missing.")
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of body) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array)
    size += bytes.byteLength
    if (size > MAX_MANAGED_ARCHIVE_BYTES) throw new CoreInternalError("The uploaded archive exceeds the limit.")
    chunks.push(bytes)
  }
  return new Uint8Array(Buffer.concat(chunks))
}

export async function finalizeManagedReleaseUploadFromStaging(input: {
  upload: ManagedReleaseUpload
  targetId: string
  publishedBy: string
  staging: ReleaseObjectStore
  sealed: ReleaseObjectStore
}) {
  const staged = await input.staging.getObject(input.upload.stagedKey)
  const bytes = await readArchive(staged.body)
  const digest = createHash("sha256").update(bytes).digest("hex")
  if (bytes.byteLength !== input.upload.archiveSize || digest !== input.upload.digest) {
    throw new ManagedReleaseArchiveValidationError("digest")
  }
  const inspected = await inspectManagedReleaseArchive({
    archive: bytes,
    kind: input.upload.kind,
    version: input.upload.version,
  })
  if (inspected.descriptorDigest !== input.upload.descriptorDigest) {
    throw new ManagedReleaseArchiveValidationError("descriptor")
  }

  const sealedKeys: string[] = []
  try {
    const result = await finalizeManagedReleaseUpload({
      upload: input.upload,
      targetId: input.targetId,
      publishedBy: input.publishedBy,
      descriptorDigest: inspected.descriptorDigest,
      archiveSize: bytes.byteLength,
      hasPreview: Boolean(inspected.preview),
      sealArtifacts: async ({ archiveKey, previewKey }) => {
        await input.sealed.putObject({
          key: archiveKey,
          body: bytes,
          contentLength: bytes.byteLength,
          contentType: "application/gzip",
          ifNoneMatch: "*",
        })
        sealedKeys.push(archiveKey)
        if (inspected.preview && previewKey) {
          await input.sealed.putObject({
            key: previewKey,
            body: inspected.preview.bytes,
            contentLength: inspected.preview.bytes.byteLength,
            contentType: inspected.preview.contentType,
            ifNoneMatch: "*",
          })
          sealedKeys.push(previewKey)
        }
      },
    })
    await input.staging.deleteObject(input.upload.stagedKey)
    return result
  } catch (error) {
    await Promise.all(sealedKeys.map((key) => input.sealed.deleteObject(key).catch(() => undefined)))
    throw error
  }
}
