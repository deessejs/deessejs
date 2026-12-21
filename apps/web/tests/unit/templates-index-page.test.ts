import { createElement } from "react"
import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { events, filterState, loaders } = vi.hoisted(() => ({
  events: [] as string[],
  filterState: { empty: false },
  loaders: {
    connection: vi.fn(),
    platform: vi.fn(),
    community: vi.fn(),
  },
}))

vi.mock("next/server", () => ({ connection: loaders.connection }))
vi.mock("@/lib/template-catalog-cache", () => ({
  getPlatformTemplateCatalog: loaders.platform,
  getCommunityTemplateCatalog: loaders.community,
}))
vi.mock("@/lib/template-filters", () => ({
  filterTemplates: (templates: unknown[]) =>
    filterState.empty ? [] : templates,
  resolveTemplateFilter: () => ({ activeTypes: [], activeFrameworks: [] }),
}))
vi.mock("@/lib/templates/urls", () => ({
  SUBMIT_TEMPLATE_URL: "https://example.test/submit",
}))
vi.mock("next/link", () => ({
  default: ({ children }: { children: ReactNode }) =>
    createElement("a", null, children),
}))
vi.mock("lucide-react", () => ({
  ArrowRight: () => createElement("span"),
  ChevronRight: () => createElement("span"),
}))
vi.mock("@workspace/ui/components/button", () => ({
  Button: ({ children }: { children: ReactNode }) =>
    createElement("button", null, children),
}))
vi.mock("@/components/marketing/flickering-grid", () => ({
  FlickeringGrid: () => createElement("div"),
}))
vi.mock("@/components/templates/category-sidebar", () => ({
  CategorySidebar: () => createElement("div", { "data-testid": "sidebar" }),
}))
vi.mock("@/components/templates/search-bar", () => ({
  SearchableTemplateGrid: () =>
    createElement("div", { "data-testid": "template-grid" }),
}))

import TemplatesError from "../../src/app/(product)/templates/error.js"
import TemplatesIndexPage from "../../src/app/(product)/templates/page.js"

const renderPage = async (type?: string) =>
  renderToStaticMarkup(
    await TemplatesIndexPage({
      searchParams: Promise.resolve(type ? { type } : {}),
    })
  )

describe("/templates index request rendering", () => {
  beforeEach(() => {
    events.length = 0
    filterState.empty = false
    loaders.connection.mockReset().mockImplementation(async () => {
      events.push("connection")
    })
    loaders.platform.mockReset().mockImplementation(async () => {
      events.push("platform")
      return { templates: [{ slug: "saas-starter" }] }
    })
    loaders.community.mockReset().mockImplementation(async () => {
      events.push("community")
      return { templates: [] }
    })
  })

  it("waits for a request before loading populated catalogs", async () => {
    const markup = await renderPage()

    expect(events).toEqual(["connection", "platform", "community"])
    expect(markup).toContain('data-testid="sidebar"')
    expect(markup).toContain('data-testid="template-grid"')
    expect(markup).not.toContain('data-testid="templates-empty"')
  })

  it("shows the global empty state only after both sources succeed empty", async () => {
    loaders.platform.mockImplementation(async () => {
      events.push("platform")
      return { templates: [] }
    })
    loaders.community.mockImplementation(async () => {
      events.push("community")
      return { templates: [] }
    })

    const markup = await renderPage()

    expect(events).toEqual(["connection", "platform", "community"])
    expect(markup).toContain('data-testid="templates-empty"')
    expect(markup).toContain("No templates")
  })

  it("keeps filter-no-match separate from a genuinely empty catalog", async () => {
    filterState.empty = true

    const markup = await renderPage("missing-category")

    expect(markup).toContain("No templates in this filter yet.")
    expect(markup).not.toContain('data-testid="templates-empty"')
  })

  it("propagates an upstream failure to the safe unavailable boundary", async () => {
    const upstreamError = new Error("private upstream detail")
    loaders.platform.mockRejectedValue(upstreamError)

    await expect(renderPage()).rejects.toBe(upstreamError)

    const markup = renderToStaticMarkup(
      createElement(TemplatesError, {
        error: upstreamError,
        reset: () => undefined,
      })
    )
    expect(markup).toContain("Couldn&#x27;t load templates")
    expect(markup).toContain("Check your connection and try again")
    expect(markup).not.toContain("private upstream detail")
    expect(markup).not.toContain('data-testid="templates-empty"')
  })
})
