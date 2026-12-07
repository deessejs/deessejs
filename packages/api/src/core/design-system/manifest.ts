import { createHash } from "node:crypto"
import {
  DesignSystemDraftInputV1,
  type DesignSystemDraftInputV1 as DraftInput,
} from "@workspace/contracts/v1"

const MAX_SOURCE_BYTES = 262_144

export function parseDesignSystemDraft(value: unknown): DraftInput {
  const parsed = DesignSystemDraftInputV1.parse(value)
  const { kind, slug, registryItem } = parsed
  if (registryItem.name !== slug) throw new Error("Registry item name must match the item slug.")
  if (registryItem.title !== parsed.metadata.title || registryItem.description !== parsed.metadata.description) {
    throw new Error("Registry item title and description must match the version metadata.")
  }
  const categories = [parsed.metadata.category, ...parsed.metadata.tags]
  if (JSON.stringify(registryItem.categories) !== JSON.stringify(categories)) {
    throw new Error("Registry item categories must match the version category and tags.")
  }
  if (registryItem.type !== (kind === "component" ? "registry:ui" : "registry:block")) {
    throw new Error("Registry item type does not match the item kind.")
  }
  if (kind === "component" && (registryItem.files.length !== 1 || registryItem.files[0]?.type !== "registry:ui")) {
    throw new Error("A Component must contain one registry:ui file.")
  }
  if (kind === "section" && registryItem.files.length < 2) {
    throw new Error("A Section must contain multiple files.")
  }
  if (kind === "section" && registryItem.files.some((file) => file.type === "registry:ui")) {
    throw new Error("Section files must use registry:component or another non-UI file type.")
  }
  const paths = new Set<string>()
  let totalBytes = 0
  for (const file of registryItem.files) {
    if (file.path.startsWith("/") || file.path.split("/").some((part) => part === ".." || part === "")) {
      throw new Error("Registry file paths must be safe relative paths.")
    }
    if (paths.has(file.path)) throw new Error("Registry file paths must be unique.")
    paths.add(file.path)
    totalBytes += Buffer.byteLength(file.content, "utf8")
  }
  if (totalBytes > MAX_SOURCE_BYTES) throw new Error("Registry source exceeds the 256 KiB limit.")
  if (kind === "section" && !registryItem.files.some((file) => file.path.endsWith(".tsx"))) {
    throw new Error("A Section must contain TSX source.")
  }
  return parsed
}

export function designSystemContentDigest(input: DraftInput): string {
  const canonical = JSON.stringify({
    kind: input.kind,
    slug: input.slug,
    metadata: input.metadata,
    registryItem: input.registryItem,
  })
  return createHash("sha256").update(canonical).digest("hex")
}
