import {
  CATALOGUE,
  GIT_DESIGN_SYSTEM_ENTRIES,
  ITEMS,
  type RegistryCatalogueItem,
} from "@workspace/content/registry"
import type { Context, Hono } from "hono"
import { API_BASE_PATH } from "../../constants/base-path.js"
import type { ApiEnv } from "../env.js"

export const mountRegistryRoutes = (api: Hono<ApiEnv>): void => {
  api.get("/r/registry.json", (c) => serveRegistryIndex(c))
  api.get("/r/design-system.json", (c) => servePublishedDesignSystem(c))
  api.get("/r/*", (c) => serveRegistryItem(c))
}

function servePublishedDesignSystem(c: Context<ApiEnv>) {
  c.header("Cache-Control", "no-store")
  return c.json({ items: GIT_DESIGN_SYSTEM_ENTRIES })
}

function serveRegistryIndex(c: Context<ApiEnv>) {
  const items: RegistryCatalogueItem[] = [...CATALOGUE.items]
  const names = new Set(items.map((item) => item.name))
  for (const entry of GIT_DESIGN_SYSTEM_ENTRIES) {
    if (names.has(entry.name)) continue
    items.push(entry.registryItem)
    names.add(entry.name)
  }
  c.header("Cache-Control", "no-store")
  return c.json({ ...CATALOGUE, items })
}

function serveRegistryItem(c: Context<ApiEnv>) {
  const path = c.req.path.slice(`${API_BASE_PATH}/r/`.length)
  if (path.endsWith("/preview.webp")) return serveVersionedPreview(c, path.split("/"))
  if (!path.endsWith(".json")) return c.text("Not found", 404)
  const segments = path.slice(0, -5).split("/")
  if (isVersionedPath(segments)) return serveVersionedItem(c, segments)
  return serveNamedItem(c, segments)
}

function serveVersionedPreview(c: Context<ApiEnv>, segments: string[]) {
  if (
    segments.length !== 5 ||
    segments[0] !== "versions" ||
    segments[4] !== "preview.webp"
  ) {
    return c.notFound()
  }
  const kind = getKind(segments[1])
  const version = Number(segments[3])
  if (!kind || !Number.isSafeInteger(version) || version < 1) {
    return c.text("Not found", 404)
  }
  const entry = GIT_DESIGN_SYSTEM_ENTRIES.find((candidate) =>
    candidate.kind === kind &&
    candidate.slug === segments[2] &&
    candidate.version === version
  )
  if (!entry?.previewPath) return c.notFound()
  c.header("Cache-Control", "public, max-age=31536000, immutable")
  return c.redirect(entry.previewPath, 307)
}

function serveVersionedItem(c: Context<ApiEnv>, segments: string[]) {
  const kind = getKind(segments[1])
  const version = Number(segments[3])
  if (!kind || !Number.isSafeInteger(version) || version < 1) {
    return c.text("Not found", 404)
  }
  const entry = GIT_DESIGN_SYSTEM_ENTRIES.find((candidate) =>
    candidate.kind === kind &&
    candidate.slug === segments[2] &&
    candidate.version === version
  )
  if (!entry) return c.text("Not found", 404)
  c.header("Cache-Control", "public, max-age=31536000, immutable")
  return c.json(entry.registryItem)
}

function serveNamedItem(c: Context<ApiEnv>, segments: string[]) {
  const key = getItemKey(segments)
  if (!key) return c.text("Not found", 404)
  const collection = segments[0] === "sections" || segments[0] === "blocks" ? ITEMS.blocks : ITEMS.components
  const gitItem = Object.entries(collection).find(([slug]) => slug === key)?.[1]
  if (gitItem) return c.json(gitItem)
  const kind = segments[0] === "sections" ? "section" : "component"
  const publishedEntry = GIT_DESIGN_SYSTEM_ENTRIES.find(
    (entry) => entry.kind === kind && entry.name === key
  )
  if (!publishedEntry) return c.text("Not found", 404)
  c.header("Cache-Control", "public, max-age=31536000, immutable")
  return c.json(publishedEntry.registryItem)
}

function isVersionedPath(parts: string[]) {
  return (
    parts.length === 4 &&
    parts[0] === "versions" &&
    getKind(parts[1]) !== null &&
    /^[1-9][0-9]*$/.test(parts[3] ?? "")
  )
}

function getKind(value: string | undefined): "component" | "section" | null {
  if (value === "components") return "component"
  if (value === "sections") return "section"
  return null
}

function getItemKey(parts: string[]): string | null {
  if (parts.length === 1) return parts[0] ?? null
  if (
    parts.length === 2 &&
    ["components", "blocks", "sections"].includes(parts[0] ?? "")
  ) {
    return parts[1] ?? null
  }
  return null
}
