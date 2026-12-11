import { CoreInternalError } from "../errors/index.js"
import { createHash } from "node:crypto"
import { serverEnv } from "@workspace/env/server"
import { validateDesignSystemImportGraph } from "./import-graph.js"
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
  validateDesignSystemImportGraph(parsed.registryItem.files, parsed.registryItem.registryDependencies)
  return parsed
}

function assertDraftMetadata(input: DraftInput): void {
  if (input.registryItem.name !== input.slug) throw new CoreInternalError("Registry item name must match the item slug.")
  if (input.registryItem.title !== input.metadata.title || input.registryItem.description !== input.metadata.description) {
    throw new CoreInternalError("Registry item title and description must match the version metadata.")
  }
  const categories = [input.metadata.category, ...input.metadata.tags]
  if (JSON.stringify(input.registryItem.categories) !== JSON.stringify(categories)) {
    throw new CoreInternalError("Registry item categories must match the version category and tags.")
  }
}

function assertRegistryKind(input: DraftInput): void {
  const allowedTypes = input.kind === "component"
    ? new Set(["registry:ui", "registry:component"])
    : new Set(["registry:block"])
  if (!allowedTypes.has(input.registryItem.type)) {
    throw new CoreInternalError("Registry item type does not match the item kind.")
  }
}

function assertDependencyProfile(input: DraftInput): void {
  const { dependencies, devDependencies, registryDependencies } = input.registryItem
  if (dependencies.length > 0 || (devDependencies?.length ?? 0) > 0) {
    throw new CoreInternalError("This registry profile does not allow npm package dependencies.")
  }
  for (const dependency of registryDependencies) {
    if (dependency !== "button") parseFirstPartyRegistryDependency(dependency)
  }
}

export type FirstPartyRegistryDependency = {
  kind: "component" | "section"
  slug: string
  version: number
  key: string
}

export function parseFirstPartyRegistryDependency(value: string): FirstPartyRegistryDependency {
  const url = parseRegistryDependencyUrl(value)
  if (!isTrustedRegistryUrl(url)) throw invalidRegistryDependency()
  const match = /^\/(?:api\/v[1-9][0-9]*\/)?r\/versions\/(components|sections)\/([a-z0-9]+(?:-[a-z0-9]+)*)\/([1-9][0-9]*)\.json$/.exec(url.pathname)
  if (!match) throw invalidRegistryDependency()
  const version = Number(match[3])
  const kind = match[1] === "components" ? "component" : "section"
  const slug = match[2]
  if (!Number.isSafeInteger(version) || !slug) throw invalidRegistryDependency()
  return { kind, slug, version, key: `${kind}:${slug}@${version}` }
}

function parseRegistryDependencyUrl(value: string): URL {
  try {
    return new URL(value)
  } catch {
    throw invalidRegistryDependency()
  }
}

function isTrustedRegistryUrl(url: URL): boolean {
  return url.origin === serverEnv.API_BASE_URL && hasNoCredentials(url) && hasNoQueryOrHash(url)
}

function hasNoCredentials(url: URL): boolean {
  return !url.username && !url.password
}

function hasNoQueryOrHash(url: URL): boolean {
  return !url.search && !url.hash
}

function invalidRegistryDependency(): Error {
  return new CoreInternalError("Registry dependencies must be the built-in Button or a pinned DeesseJS version URL.")
}

function assertRegistryFiles(input: DraftInput): void {
  const paths = new Set<string>()
  const targets = new Set<string>()
  let totalBytes = 0
  for (const file of input.registryItem.files) {
    registerRegistryFile(file, paths, targets)
    totalBytes += Buffer.byteLength(file.content, "utf8")
  }
  assertNoFileDirectoryCollisions(paths)
  if (totalBytes > MAX_SOURCE_BYTES) throw new CoreInternalError("Registry source exceeds the 256 KiB limit.")
  if (input.kind === "section" && !input.registryItem.files.some((file) => file.path.endsWith(".tsx"))) {
    throw new CoreInternalError("A Section must contain TSX source.")
  }
}

function registerRegistryFile(
  file: DraftInput["registryItem"]["files"][number],
  paths: Set<string>,
  targets: Set<string>,
): void {
  const path = assertSafePath(file.path, "Registry file paths")
  if (file.path !== path) throw new CoreInternalError("Registry file paths must use normalized Unicode.")
  if (paths.has(path)) throw new CoreInternalError("Registry file paths must be unique after normalization.")
  paths.add(path)
  if (!file.target) return
  const target = assertSafeTarget(file.target)
  if (file.target !== target) throw new CoreInternalError("Registry file targets must use normalized Unicode.")
  if (targets.has(target)) throw new CoreInternalError("Registry file targets must be unique after normalization.")
  targets.add(target)
}

function assertNoFileDirectoryCollisions(paths: Set<string>): void {
  for (const path of paths) {
    const conflictsWithDirectory = [...paths].some((candidate) =>
      candidate !== path && candidate.startsWith(`${path}/`)
    )
    if (conflictsWithDirectory) throw new CoreInternalError("Registry file paths cannot use a file as a directory.")
  }
}

function assertSafePath(path: string, label: string): string {
  const normalized = path.normalize("NFC")
  assertPathIsSafe(normalized, label)
  return normalized
}

function assertPathIsSafe(path: string, label: string): void {
  const hasUnsafeCharacter = path.startsWith("/") || path.includes("\\") || path.includes(":") || hasControlCharacter(path)
  const hasUnsafeSegment = path.split("/").some((part) => part === ".." || part === "" || part === ".")
  if (!path || hasUnsafeCharacter || hasUnsafeSegment) {
    throw new CoreInternalError(`${label} must be safe relative paths.`)
  }
}

function hasControlCharacter(value: string): boolean {
  for (const character of value) {
    const code = character.charCodeAt(0)
    if (code < 32 || code === 127) return true
  }
  return false
}

function assertSafeTarget(target: string): string {
  const normalized = target.normalize("NFC")
  const placeholder = ["@components/", "@ui/", "@lib/", "@hooks/"].find((prefix) => normalized.startsWith(prefix))
  const path = placeholder ? normalized.slice(placeholder.length) : normalized.startsWith("~/") ? normalized.slice(2) : normalized
  if (!path) throw new CoreInternalError("Registry file targets must include a file path.")
  assertSafePath(path, "Registry file targets")
  return normalized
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
