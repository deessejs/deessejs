import { beforeEach, describe, expect, it, vi } from "vitest"

const publishedRegistry = vi.hoisted(() => ({
  list: vi.fn(async () => [] as Array<{
    $schema: "https://ui.shadcn.com/schema/registry-item.json"
    name: string
    type: "registry:ui" | "registry:component" | "registry:block"
    title: string
    description: string
    dependencies: string[]
    registryDependencies: string[]
    categories: string[]
    files: Array<{ path: string; type: "registry:ui" | "registry:component" | "registry:lib" | "registry:hook" | "registry:file" | "registry:page" | "registry:block" | "registry:theme" | "registry:style" | "registry:base" | "registry:item"; content: string; target?: string }>
  }>),
  get: vi.fn(async () => null as null | {
    $schema: "https://ui.shadcn.com/schema/registry-item.json"
    name: string
    type: "registry:ui" | "registry:component" | "registry:block"
    title: string
    description: string
    dependencies: string[]
    registryDependencies: string[]
    categories: string[]
    files: Array<{ path: string; type: "registry:ui" | "registry:component" | "registry:lib" | "registry:hook" | "registry:file" | "registry:page" | "registry:block" | "registry:theme" | "registry:style" | "registry:base" | "registry:item"; content: string; target?: string }>
  }),
}))

import { API_BASE_PATH } from "../../src/constants/base-path.js"
import { Hono } from "hono"
import type { CoreClient } from "@workspace/core/client"
import type { ApiEnv } from "../../src/http/env.js"
import { mountRegistryRoutes } from "../../src/http/routes/registry.js"
import { testCoreClient } from "../fixtures/core-client.js"
import { apiHost as api } from "../../src/host.js"
import { serverEnv } from "@workspace/env/server"

const publishedEntries = vi.fn(testCoreClient.designSystem.listPublishedDesignSystemEntries)

const registryCore: CoreClient = {
  ...testCoreClient,
  designSystem: {
    ...testCoreClient.designSystem,
    listPublishedRegistryItems: publishedRegistry.list,
    getPublishedRegistryItem: publishedRegistry.get,
    listPublishedDesignSystemEntries: publishedEntries,
  },
}
const registryApi = new Hono<ApiEnv>().basePath(API_BASE_PATH)
mountRegistryRoutes(registryApi, registryCore)

describe("public web HTTP endpoints", () => {
  beforeEach(() => {
    publishedRegistry.list.mockResolvedValue([])
    publishedRegistry.get.mockResolvedValue(null)
    publishedEntries.mockResolvedValue([])
  })

  it("serves the shadcn registry index as JSON", async () => {
    const response = await registryApi.request(`${API_BASE_PATH}/r/registry.json`)
    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toContain("application/json")
    const body = await response.json()
    expect(body.name).toBe("deessejs")
    expect(body.items.map((item: { name: string }) => item.name)).toEqual(["button", "input", "badge", "gtgg"])
  })

  it("serves registry items and returns 404 for unknown items", async () => {
    const response = await registryApi.request(`${API_BASE_PATH}/r/button.json`)
    expect(response.status).toBe(200)
    expect((await response.json()).name).toBe("button")
    const namespaced = await registryApi.request(`${API_BASE_PATH}/r/components/button.json`)
    expect(namespaced.status).toBe(200)
    expect((await namespaced.json()).name).toBe("button")
    const missing = await registryApi.request(`${API_BASE_PATH}/r/does-not-exist.json`)
    expect(missing.status).toBe(404)
    expect(await missing.text()).toBe("Not found")
    expect((await registryApi.request(`${API_BASE_PATH}/r/button/extra.json`)).status).toBe(404)
    expect((await registryApi.request(`${API_BASE_PATH}/r/button`)).status).toBe(404)
    expect((await registryApi.request(`${API_BASE_PATH}/r/sections/button.json`)).status).toBe(404)
    const published = await registryApi.request(`${API_BASE_PATH}/r/components/gtgg.json`)
    expect(published.status).toBe(200)
    expect((await published.json()).files[0].path).toBe("components/ui/gtgg.tsx")
    const versioned = await registryApi.request(`${API_BASE_PATH}/r/versions/components/gtgg/1.json`)
    expect(versioned.status).toBe(200)
    expect(versioned.headers.get("cache-control")).toContain("immutable")
  })

  it("includes only the active published registry items in public discovery", async () => {
    const item = {
      $schema: "https://ui.shadcn.com/schema/registry-item.json" as const,
      name: "notice-card",
      type: "registry:block" as const,
      title: "Notice card",
      description: "A multi-file Section.",
      dependencies: [],
      registryDependencies: [],
      categories: ["content", "notice"],
      files: [
        { path: "notice-card.tsx", type: "registry:component" as const, target: "@components/sections/notice-card.tsx", content: "export function NoticeCard() {}" },
        { path: "notice-card-copy.tsx", type: "registry:component" as const, target: "@components/sections/notice-card-copy.tsx", content: "export function NoticeCardCopy() {}" },
      ],
    }
    publishedRegistry.list.mockResolvedValue([item])
    publishedRegistry.get.mockResolvedValue(item)
    const index = await registryApi.request(`${API_BASE_PATH}/r/registry.json`)
    expect(index.headers.get("cache-control")).toBe("no-store")
    expect((await index.json()).items.map((entry: { name: string }) => entry.name)).toContain("notice-card")

    const current = await registryApi.request(`${API_BASE_PATH}/r/sections/notice-card.json`)
    expect(current.headers.get("cache-control")).toBe("no-store")
    expect((await current.json()).type).toBe("registry:block")
    const immutable = await registryApi.request(`${API_BASE_PATH}/r/versions/sections/notice-card/1.json`)
    expect(immutable.headers.get("cache-control")).toContain("immutable")
    expect((await immutable.json()).files).toHaveLength(2)
  })

  it("serves a one-file registry:component Component through component routes", async () => {
    const item = {
      $schema: "https://ui.shadcn.com/schema/registry-item.json" as const,
      name: "call-to-action",
      type: "registry:component" as const,
      title: "Call to action",
      description: "A one-file composition.",
      dependencies: [],
      registryDependencies: ["button"],
      categories: ["marketing"],
      files: [{ path: "registry/default/call-to-action.tsx", type: "registry:component" as const, target: "@components/call-to-action.tsx", content: "export function CallToAction() {}" }],
    }
    publishedRegistry.list.mockResolvedValue([item])
    publishedRegistry.get.mockResolvedValue(item)
    publishedEntries.mockResolvedValue([{
      kind: "component",
      slug: item.name,
      name: item.name,
      type: item.type,
      version: 1,
      metadata: { title: item.title, description: item.description, category: "marketing", tags: [], sortOrder: 1 },
      registryItem: item,
      previewPath: null,
      contentDigest: "a".repeat(64),
    }])
    const catalogue = await registryApi.request(`${API_BASE_PATH}/r/design-system.json`)
    expect((await catalogue.json()).items).toMatchObject([
      { kind: "component", slug: "gtgg", version: 1 },
    ])
    const current = await registryApi.request(`${API_BASE_PATH}/r/components/call-to-action.json`)
    expect(current.status).toBe(200)
    expect((await current.json()).type).toBe("registry:component")
  })

  it("serves the blog RSS with canonical links and cache headers", async () => {
    const response = await api.request(`${API_BASE_PATH}/blog/feed.xml`)
    const body = await response.text()
    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toBe("application/rss+xml; charset=utf-8")
    expect(response.headers.get("cache-control")).toBe("public, max-age=3600, s-maxage=3600")
    expect(body).toContain(`<link>${serverEnv.WEB_URL}/blog</link>`)
    expect(body).toContain(`${serverEnv.WEB_URL}/blog/welcome`)
    const dates = [...body.matchAll(/<pubDate>([^<]+)<\/pubDate>/g)]
      .map((match) => match[1])
      .filter((date): date is string => typeof date === "string")
      .map(Date.parse)
    expect(dates).toEqual([...dates].sort((a, b) => b - a))
  })

  it("serves the changelog RSS with canonical links and cache headers", async () => {
    const response = await api.request(`${API_BASE_PATH}/changelog/feed.xml`)
    const body = await response.text()
    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toBe("application/rss+xml; charset=utf-8")
    expect(response.headers.get("cache-control")).toBe("public, max-age=3600, s-maxage=3600")
    expect(body).toContain(`<link>${serverEnv.WEB_URL}/changelog</link>`)
    expect(body).toContain(`${serverEnv.WEB_URL}/changelog/0.3.1`)
    const versions = [...body.matchAll(/<guid isPermaLink="true">[^<]*\/changelog\/(\d+\.\d+\.\d+)<\/guid>/g)].map((match) => match[1])
    expect(versions).toEqual(["0.3.1", "0.3.0", "0.2.1", "0.2.0", "0.1.1", "0.1.0"])
  })

  it("serves paginated blog posts and preserves validation statuses", async () => {
    const response = await api.request(`${API_BASE_PATH}/blog/posts?page=1`)
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.page).toBe(1)
    expect(body.posts).toHaveLength(9)
    expect(body.posts[0].date >= body.posts[1].date).toBe(true)
    expect(body.posts[0]).toMatchObject({
      title: expect.any(String),
      description: expect.any(String),
      tags: expect.any(Array),
      authors: [{ handle: "admin", name: "David Pereira" }],
    })
    expect(body.posts[0].slug).toEqual(expect.any(String))
    expect(body.posts[0].url).toBe(`/blog/${body.posts[0].slug}`)
    expect(body.posts[0].readingTime).toEqual(expect.any(Number))
    expect(body.posts.every((post: { readingTime: number }) => post.readingTime >= 1)).toBe(true)
    expect((await api.request(`${API_BASE_PATH}/blog/posts?page=0`)).status).toBe(400)
    expect((await api.request(`${API_BASE_PATH}/blog/posts?page=1&tag=unknown`)).status).toBe(404)
    expect((await api.request(`${API_BASE_PATH}/api/blog/posts?page=1`)).status).toBe(404)
  })
})
