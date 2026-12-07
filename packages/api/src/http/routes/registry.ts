import { CATALOGUE, ITEMS } from "@workspace/content/registry"
import type { Hono } from "hono"
import { API_BASE_PATH } from "../../constants/base-path.js"
import type { ApiEnv } from "../env.js"
import { getPublishedRegistryItem, listPublishedRegistryItems } from "../../core/design-system/publication.js"

export const mountRegistryRoutes = (api: Hono<ApiEnv>): void => {
  api.get("/r/registry.json", async (c) => {
    const dynamicItems = await listPublishedRegistryItems()
    const staticNames = new Set(CATALOGUE.items.map((item) => item.name))
    const items = [
      ...CATALOGUE.items,
      ...dynamicItems.filter((item) => !staticNames.has(item.name)),
    ]
    c.header("Cache-Control", "no-store")
    return c.json({ ...CATALOGUE, items })
  })
  api.get("/r/*", async (c) => {
    const path = c.req.path.slice(`${API_BASE_PATH}/r/`.length)
    if (!path.endsWith(".json")) return c.text("Not found", 404)
    const name = path.slice(0, -5)
    const segments = name.split("/")
    const versioned = segments.length === 4 && segments[0] === "versions" &&
      (segments[1] === "components" || segments[1] === "sections")
    if (versioned) {
      const versionText = segments[3]
      if (!versionText || !/^[1-9][0-9]*$/.test(versionText)) return c.text("Not found", 404)
      const version = await getPublishedRegistryItem({
        kind: segments[1] === "components" ? "component" : "section",
        slug: segments[2] ?? "",
        version: Number(versionText),
      })
      if (!version) return c.text("Not found", 404)
      c.header("Cache-Control", "public, max-age=31536000, immutable")
      return c.json(version)
    }

    const dynamicKind = segments.length === 2 && segments[0] === "components"
      ? "component"
      : segments.length === 2 && segments[0] === "sections"
        ? "section"
        : null
    const namespacedStatic = segments.length === 2 &&
      (segments[0] === "components" || segments[0] === "blocks")
    if (segments.length !== 1 && !namespacedStatic && !dynamicKind) return c.text("Not found", 404)
    const key = namespacedStatic || dynamicKind ? segments[1] : segments[0]
    const staticGroup = namespacedStatic && segments[0] === "blocks" ? ITEMS.blocks : ITEMS.components
    const staticItem = Object.entries(staticGroup).find(([entry]) => entry === key)?.[1]
    if (staticItem) return c.json(staticItem)

    const kind = dynamicKind ?? (segments.length === 1 ? "component" : null)
    if (!kind || !key) return c.text("Not found", 404)
    const published = await getPublishedRegistryItem({ kind, slug: key })
    if (!published) return c.text("Not found", 404)
    c.header("Cache-Control", "no-store")
    return c.json(published)
  })
}
