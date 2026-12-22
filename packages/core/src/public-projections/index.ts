import { createHash } from "node:crypto"
import { Buffer } from "node:buffer"
import {
  PublicBlockProjectionEnvelopeV1,
  PublicBlockProjectionV1,
  PublicTemplateProjectionEnvelopeV1,
  PublicTemplateProjectionV1,
  type PublicBlockProjectionV1 as PublicBlockProjection,
  type PublicTemplateProjectionV1 as PublicTemplateProjection,
} from "@workspace/contracts/public-projection/v1"
import { z } from "zod"
import { ObjectNotFoundError, type ObjectStorage } from "@workspace/storage"

export interface PublicProjectionObjectPort {
  read(key: string): Promise<Uint8Array | null>
  write(input: { key: string; bytes: Uint8Array; contentType: "application/json" }): Promise<void>
}

export interface PublicProjectionAdapter<T> {
  publish(entries: readonly T[]): Promise<{ key: string; revision: string; tag: string }>
  read(revision: string): Promise<readonly T[] | null>
}

/** Adapts the existing S3-compatible storage port without selecting a provider. */
export function createPublicProjectionObjectPort(storage: Pick<ObjectStorage, "getObject" | "putObject">): PublicProjectionObjectPort {
  return {
    async read(key) {
      let object: Awaited<ReturnType<typeof storage.getObject>>
      try {
        object = await storage.getObject(key)
      } catch (error) {
        if (error instanceof ObjectNotFoundError) return null
        throw error
      }
      const { body } = object
      if (!body) return null
      const chunks: Uint8Array[] = []
      for await (const chunk of body) {
        chunks.push(typeof chunk === "string" ? new TextEncoder().encode(chunk) : chunk)
      }
      return new Uint8Array(Buffer.concat(chunks))
    },
    async write({ key, bytes, contentType }) {
      await storage.putObject({ key, body: bytes, contentLength: bytes.byteLength, contentType, ifNoneMatch: "*" })
    },
  }
}

function canonicalValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalValue)
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0).map(([key, item]) => [key, canonicalValue(item)])
    )
  }
  return value
}

export function canonicalJsonBytes(value: unknown): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(canonicalValue(value)))
}

function digest(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex")
}

function createAdapter<T>(input: {
  resource: "templates" | "blocks"
  keyPrefix: "public-projections/v1/templates" | "public-projections/v1/blocks"
  entrySchema: z.ZodType<T>
  envelopeSchema: typeof PublicTemplateProjectionEnvelopeV1 | typeof PublicBlockProjectionEnvelopeV1
  port: PublicProjectionObjectPort
}): PublicProjectionAdapter<T> {
  return {
    async publish(entries) {
      const sanitized = entries.map((entry) => input.entrySchema.parse(entry))
      const revision = digest(canonicalJsonBytes(sanitized))
      const unsignedEnvelope = { format: "deessejs.public-projection" as const, version: 1 as const, resource: input.resource, revision, entries: sanitized }
      const tag = digest(canonicalJsonBytes(unsignedEnvelope))
      const envelope = input.envelopeSchema.parse({ ...unsignedEnvelope, tag })
      const key = `${input.keyPrefix}/${revision}.json`
      await input.port.write({ key, bytes: canonicalJsonBytes(envelope), contentType: "application/json" })
      return { key, revision, tag }
    },
    async read(revision) {
      if (!/^[a-f0-9]{64}$/.test(revision)) return null
      const candidates = await input.port.read(`${input.keyPrefix}/${revision}.json`)
      if (!candidates) return null
      const text = new TextDecoder("utf-8", { fatal: true }).decode(candidates)
      const parsed: unknown = JSON.parse(text)
      const envelope = input.envelopeSchema.parse(parsed)
      if (new TextDecoder().decode(canonicalJsonBytes(envelope)) !== text) return null
      if (envelope.revision !== revision) return null
      const { tag, ...unsignedEnvelope } = envelope
      if (digest(canonicalJsonBytes(unsignedEnvelope)) !== tag) return null
      if (digest(canonicalJsonBytes(envelope.entries)) !== revision) return null
      return envelope.entries.map((entry) => input.entrySchema.parse(entry))
    },
  }
}

export function createTemplateProjectionAdapter(port: PublicProjectionObjectPort): PublicProjectionAdapter<PublicTemplateProjection> {
  return createAdapter({ resource: "templates", keyPrefix: "public-projections/v1/templates", entrySchema: PublicTemplateProjectionV1, envelopeSchema: PublicTemplateProjectionEnvelopeV1, port })
}

export function createBlockProjectionAdapter(port: PublicProjectionObjectPort): PublicProjectionAdapter<PublicBlockProjection> {
  return createAdapter({ resource: "blocks", keyPrefix: "public-projections/v1/blocks", entrySchema: PublicBlockProjectionV1, envelopeSchema: PublicBlockProjectionEnvelopeV1, port })
}

export function projectPublicBlockMetadata(input: {
  ownerType: "platform" | "organization"
  organizationSlug: string | null
  reviewStatus: "draft" | "pending" | "approved" | "rejected"
  publicationState: "private" | "current" | "superseded"
  access: "free" | "paid"
  slug: string
  name: string
  description: string
  category: string
}): PublicBlockProjection | null {
  if (input.reviewStatus !== "approved" || input.publicationState !== "current") return null
  const owner = input.ownerType === "platform"
    ? input.organizationSlug === null ? { type: "official" as const } : null
    : input.organizationSlug === null ? null : { type: "community" as const, organizationSlug: input.organizationSlug }
  if (!owner) return null
  const projected = PublicBlockProjectionV1.safeParse({ owner, slug: input.slug, name: input.name, description: input.description, category: input.category, access: input.access })
  return projected.success ? projected.data : null
}

export function projectTemplateMetadata(input: {
  slug: string
  name: string
  description: string
  owner: string | null
  repo: string | null
  license: string
  category: string
  labels: string[]
  access: "free" | "paid"
  sourceType: "github" | "managed"
  updatedAt: string | null
  stars: number | null
}): PublicTemplateProjection {
  return PublicTemplateProjectionV1.parse(input)
}
