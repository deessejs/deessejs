import { CATALOGUE, ITEMS } from "@workspace/content/registry"
import { Readable } from "node:stream"
import { getAvatarStorage } from "@workspace/core/avatars/storage"
import type { CoreClient } from "@workspace/core/client"
import type { Context, Hono } from "hono"
import { API_BASE_PATH } from "../../constants/base-path.js"
import type { ApiEnv } from "../env.js"
export const mountRegistryRoutes = (
  api: Hono<ApiEnv>,
  core: CoreClient
): void => {
  api.get("/r/registry.json", (c) => serveRegistryIndex(c, core))
  api.get("/r/design-system.json", (c) => servePublishedDesignSystem(c, core))
  api.get("/r/*", (c) => serveRegistryItem(c, core))
}

async function servePublishedDesignSystem(
  c: Context<ApiEnv>,
  core: CoreClient
) {
  const entries = await core.designSystem.listPublishedDesignSystemEntries()
  const items = entries.map((entry) => ({
    ...entry,
    previewPath: entry.previewPath
      ? `${API_BASE_PATH}${entry.previewPath}`
      : null,
  }))
  c.header("Cache-Control", "no-store")
  return c.json({ items })
}

async function serveRegistryIndex(c: Context<ApiEnv>, core: CoreClient) {
  const dynamicItems = await core.designSystem.listPublishedRegistryItems()
  const staticNames = new Set(CATALOGUE.items.map((item) => item.name))
  const items = [
    ...CATALOGUE.items,
    ...dynamicItems.filter((item) => !staticNames.has(item.name)),
  ]
  c.header("Cache-Control", "no-store")
  return c.json({ ...CATALOGUE, items })
}

async function serveRegistryItem(c: Context<ApiEnv>, core: CoreClient) {
  const path = c.req.path.slice(`${API_BASE_PATH}/r/`.length)
  if (path.endsWith("/preview.webp"))
    return serveVersionedRegistryPreview(c, path.split("/"), core)
  if (!path.endsWith(".json")) return c.text("Not found", 404)
  const segments = path.slice(0, -5).split("/")
  if (isVersionedRegistryPath(segments))
    return serveVersionedRegistryItem(c, segments, core)
  return serveNamedRegistryItem(c, segments, core)
}

async function serveVersionedRegistryPreview(
  c: Context<ApiEnv>,
  segments: string[],
  core: CoreClient
) {
  if (segments.length !== 5) return c.notFound()
  if (segments[0] !== "versions") return c.notFound()
  const kind = getDesignSystemRegistryKind(segments[1])
  if (!kind || segments[4] !== "preview.webp") return c.notFound()
  const versionText = segments[3]
  if (!versionText || !/^[1-9][0-9]*$/.test(versionText)) return c.notFound()
  const image = await core.designSystem.getPublishedRegistryImage({
    kind,
    slug: segments[2] ?? "",
    version: Number(versionText),
  })
  if (!image) return c.notFound()
  const result = await getAvatarStorage().getObject(image.key)
  if (!result.body) return c.notFound()
  c.header("Cache-Control", "public, max-age=31536000, immutable")
  c.header("Content-Type", "image/webp")
  c.header("X-Content-Type-Options", "nosniff")
  if (result.contentLength !== undefined)
    c.header("Content-Length", String(result.contentLength))
  return c.body(Readable.toWeb(result.body))
}

function getDesignSystemRegistryKind(
  segment: string | undefined
): "component" | "section" | null {
  if (segment === "components") return "component"
  if (segment === "sections") return "section"
  return null
}

function isVersionedRegistryPath(segments: string[]): boolean {
  return (
    segments.length === 4 &&
    segments[0] === "versions" &&
    (segments[1] === "components" || segments[1] === "sections")
  )
}

async function serveVersionedRegistryItem(
  c: Context<ApiEnv>,
  segments: string[],
  core: CoreClient
) {
  const versionText = segments[3]
  if (!versionText || !/^[1-9][0-9]*$/.test(versionText))
    return c.text("Not found", 404)
  const versionNumber = Number(versionText)
  if (!Number.isSafeInteger(versionNumber)) return c.text("Not found", 404)
  const version = await core.designSystem.getPublishedRegistryItem({
    kind: segments[1] === "components" ? "component" : "section",
    slug: segments[2] ?? "",
    version: versionNumber,
  })
  if (!version) return c.text("Not found", 404)
  c.header("Cache-Control", "public, max-age=31536000, immutable")
  return c.json(version)
}

async function serveNamedRegistryItem(
  c: Context<ApiEnv>,
  segments: string[],
  core: CoreClient
) {
  const key = getRegistryItemKey(segments)
  if (!key) return c.text("Not found", 404)
  const staticItem = getStaticRegistryItem(segments, key)
  if (staticItem) return c.json(staticItem)
  const kind = getDynamicRegistryKind(segments)
  if (!kind) return c.text("Not found", 404)
  const published = await core.designSystem.getPublishedRegistryItem({
    kind,
    slug: key,
  })
  if (!published) return c.text("Not found", 404)
  c.header("Cache-Control", "no-store")
  return c.json(published)
}

function getRegistryItemKey(segments: string[]): string | null {
  if (segments.length === 1) return segments[0] ?? null
  if (
    segments.length === 2 &&
    ["components", "blocks", "sections"].includes(segments[0] ?? "")
  ) {
    return segments[1] ?? null
  }
  return null
}

function getStaticRegistryItem(segments: string[], key: string) {
  if (segments.length === 1)
    return Object.entries(ITEMS.components).find(
      ([entry]) => entry === key
    )?.[1]
  if (segments[0] === "sections") return undefined
  const group = segments[0] === "blocks" ? ITEMS.blocks : ITEMS.components
  return Object.entries(group).find(([entry]) => entry === key)?.[1]
}

function getDynamicRegistryKind(
  segments: string[]
): "component" | "section" | null {
  if (segments.length === 1) return "component"
  if (segments[0] === "components") return "component"
  if (segments[0] === "sections") return "section"
  return null
}
