import { createHash } from "node:crypto"
import {
  DesignSystemDraftInputV1,
  type DesignSystemDraftInputV1 as DraftInput,
} from "@workspace/contracts/v1"

const MAX_SOURCE_BYTES = 262_144

export function parseDesignSystemDraft(value: unknown): DraftInput {
  const parsed = DesignSystemDraftInputV1.parse(value)
  assertDraftMetadata(parsed)
  assertRegistryKind(parsed)
  assertDependencyProfile(parsed)
  assertRegistryFiles(parsed)
  return parsed
}

function assertDraftMetadata(input: DraftInput): void {
  if (input.registryItem.name !== input.slug) throw new Error("Registry item name must match the item slug.")
  if (input.registryItem.title !== input.metadata.title || input.registryItem.description !== input.metadata.description) {
    throw new Error("Registry item title and description must match the version metadata.")
  }
  const categories = [input.metadata.category, ...input.metadata.tags]
  if (JSON.stringify(input.registryItem.categories) !== JSON.stringify(categories)) {
    throw new Error("Registry item categories must match the version category and tags.")
  }
}

function assertRegistryKind(input: DraftInput): void {
  const expectedType = input.kind === "component" ? "registry:ui" : "registry:block"
  if (input.registryItem.type !== expectedType) throw new Error("Registry item type does not match the item kind.")
  if (input.kind === "component") {
    if (input.registryItem.files.length !== 1 || input.registryItem.files[0]?.type !== "registry:ui") {
      throw new Error("A Component must contain one registry:ui file.")
    }
    return
  }
  if (input.registryItem.files.length < 2) throw new Error("A Section must contain multiple files.")
  if (input.registryItem.files.some((file) => file.type === "registry:ui")) {
    throw new Error("Section files must use registry:component or another non-UI file type.")
  }
}

function assertDependencyProfile(input: DraftInput): void {
  const { dependencies, devDependencies, registryDependencies } = input.registryItem
  if (dependencies.length > 0 || (devDependencies?.length ?? 0) > 0 || registryDependencies.length > 0) {
    throw new Error("This registry profile does not allow package or registry dependencies.")
  }
}

function assertRegistryFiles(input: DraftInput): void {
  const paths = new Set<string>()
  let totalBytes = 0
  for (const file of input.registryItem.files) {
    assertSafePath(file.path, "Registry file paths")
    if (file.target) assertSafePath(file.target, "Registry file targets")
    if (paths.has(file.path)) throw new Error("Registry file paths must be unique.")
    paths.add(file.path)
    totalBytes += Buffer.byteLength(file.content, "utf8")
  }
  if (totalBytes > MAX_SOURCE_BYTES) throw new Error("Registry source exceeds the 256 KiB limit.")
  if (input.kind === "section" && !input.registryItem.files.some((file) => file.path.endsWith(".tsx"))) {
    throw new Error("A Section must contain TSX source.")
  }
}

function assertSafePath(path: string, label: string): void {
  if (path.startsWith("/") || path.includes("\\") || path.includes(":") ||
    path.split("/").some((part) => part === ".." || part === "" || part === ".")) {
    throw new Error(`${label} must be safe relative paths.`)
  }
}

export function designSystemContentDigest(input: DraftInput): string {
  const canonical = JSON.stringify({
    kind: input.kind,
    slug: input.slug,
    metadata: input.metadata,
    registryItem: input.registryItem,
    previewImageObjectId: input.previewImageObjectId,
  })
  return createHash("sha256").update(canonical).digest("hex")
}
