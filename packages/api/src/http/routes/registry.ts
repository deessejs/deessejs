import { CATALOGUE, GIT_DESIGN_SYSTEM_ENTRIES, ITEMS } from "@workspace/content/registry"
import { Readable } from "node:stream"
import { getAvatarStorage } from "@workspace/core/avatars/storage"
import type { CoreClient } from "@workspace/core/client"
import type { Context, Hono } from "hono"
import { API_BASE_PATH } from "../../constants/base-path.js"
import type { ApiEnv } from "../env.js"

export const mountRegistryRoutes = (api: Hono<ApiEnv>, core: CoreClient): void => {
  api.get("/r/registry.json", (c) => serveRegistryIndex(c, core))
  api.get("/r/design-system.json", (c) => servePublishedDesignSystem(c))
  api.get("/r/*", (c) => serveRegistryItem(c, core))
}

function servePublishedDesignSystem(c: Context<ApiEnv>) {
  c.header("Cache-Control", "no-store")
  return c.json({ items: GIT_DESIGN_SYSTEM_ENTRIES })
}

async function serveRegistryIndex(c: Context<ApiEnv>, core: CoreClient) {
  const dynamicItems = await core.designSystem.listPublishedRegistryItems()
  const staticNames = new Set(CATALOGUE.items.map((item) => item.name))
  const items = [...CATALOGUE.items, ...dynamicItems.filter((item) => !staticNames.has(item.name))]
  c.header("Cache-Control", "no-store")
  return c.json({ ...CATALOGUE, items })
}

async function serveRegistryItem(c: Context<ApiEnv>, core: CoreClient) {
  const path = c.req.path.slice(`${API_BASE_PATH}/r/`.length)
  if (path.endsWith("/preview.webp")) return serveVersionedPreview(c, path.split("/"), core)
  if (!path.endsWith(".json")) return c.text("Not found", 404)
  const segments = path.slice(0, -5).split("/")
  if (isVersionedPath(segments)) return serveVersionedItem(c, segments, core)
  return serveNamedItem(c, segments, core)
}

async function serveVersionedPreview(c: Context<ApiEnv>, segments: string[], core: CoreClient) {
  if (segments.length !== 5 || segments[0] !== "versions" || segments[4] !== "preview.webp") return c.notFound()
  const kind = getKind(segments[1])
  const version = Number(segments[3])
  if (!kind || !Number.isSafeInteger(version) || version < 1) return c.text("Not found", 404)
  const image = await core.designSystem.getPublishedRegistryImage({ kind, slug: segments[2] ?? "", version })
  if (!image) return c.notFound()
  const result = await getAvatarStorage().getObject(image.key)
  if (!result.body) return c.notFound()
  c.header("Cache-Control", "public, max-age=31536000, immutable")
  c.header("Content-Type", "image/webp")
  c.header("X-Content-Type-Options", "nosniff")
  if (result.contentLength !== undefined) c.header("Content-Length", String(result.contentLength))
  return c.body(Readable.toWeb(result.body))
}

async function serveVersionedItem(c: Context<ApiEnv>, segments: string[], core: CoreClient) {
  const kind = getKind(segments[1])
  const version = Number(segments[3])
  if (!kind || !Number.isSafeInteger(version) || version < 1) return c.notFound()
  const gitEntry = GIT_DESIGN_SYSTEM_ENTRIES.find((entry) => entry.kind === kind && entry.slug === segments[2] && entry.version === version)
  if (gitEntry) {
    c.header("Cache-Control", "public, max-age=31536000, immutable")
    return c.json(gitEntry.registryItem)
  }
  const legacy = await core.designSystem.getPublishedRegistryItem({ kind, slug: segments[2] ?? "", version })
  if (!legacy) return c.text("Not found", 404)
  c.header("Cache-Control", "public, max-age=31536000, immutable")
  return c.json(legacy)
}

async function serveNamedItem(c: Context<ApiEnv>, segments: string[], core: CoreClient) {
  const key = getItemKey(segments)
  if (!key) return c.text("Not found", 404)
  const collection = segments[0] === "sections" || segments[0] === "blocks" ? ITEMS.blocks : ITEMS.components
  const gitItem = Object.entries(collection).find(([slug]) => slug === key)?.[1]
  if (gitItem) return c.json(gitItem)
  const kind = getKind(segments[0] === "sections" ? "sections" : "components")
  if (!kind) return c.notFound()
  const legacy = await core.designSystem.getPublishedRegistryItem({ kind, slug: key })
  if (!legacy) return c.text("Not found", 404)
  c.header("Cache-Control", "no-store")
  return c.json(legacy)
}

function isVersionedPath(parts: string[]) {
  return parts.length === 4 && parts[0] === "versions" && getKind(parts[1]) !== null && /^[1-9][0-9]*$/.test(parts[3] ?? "")
}

function getKind(value: string | undefined): "component" | "section" | null {
  if (value === "components") return "component"
  if (value === "sections") return "section"
  return null
}

function getItemKey(parts: string[]): string | null {
  if (parts.length === 1) return parts[0] ?? null
  if (parts.length === 2 && ["components", "blocks", "sections"].includes(parts[0] ?? "")) return parts[1] ?? null
  return null
}
