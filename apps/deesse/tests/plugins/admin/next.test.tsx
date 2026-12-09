import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { admin, createAdminPages, matchAdminPage, normalizeAdminPath, resolveAdminPage } from "../../../src/plugins/admin/index.js"
import { AdminPage, type AdminPageProps } from "../../../src/plugins/admin/next.js"
import { ClientPage } from "./fixtures/client-page.js"

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ host: "localhost" })),
}))

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND")
  }),
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`)
  }),
}))

function ReportsPage() {
  return <p>Reports page content</p>
}

function createRuntime(
  role: string | undefined = "admin",
  includeAdminPlugin = true,
  pages = adminOutput.pages,
): AdminPageProps["runtime"] {
  return {
    auth: {
      api: {
        getSession: vi.fn(async () => ({
          session: { id: "session-1" },
          user: { id: "user-1", email: "admin@example.test", role, name: "Ada" },
        })),
      },
    },
    plugins: {
      get: vi.fn((id: string) =>
        id === admin.definition.id && includeAdminPlugin ? { ...adminOutput, pages } : undefined,
      ),
    },
  }
}

const adminRegistration = admin({
  pages: [{ path: "/reports/", title: "Reports", component: ReportsPage }],
})
const adminOutput = adminRegistration.definition.handler(
  adminRegistration.definition.args.parse(adminRegistration.args),
)

describe("AdminPage routing", () => {
  beforeEach(() => vi.clearAllMocks())

  it("returns the admin plugin registration and retains pages in its processed output", () => {
    expect(adminRegistration.id).toBe(adminRegistration.definition.id)
    expect(adminRegistration.id).toBe("admin")
    expect(adminOutput.pages.map(({ path, title }) => ({ path, title }))).toEqual([
      { path: "", title: "Overview" },
      { path: "reports", title: "Reports" },
    ])
  })

  it("renders the root page from the runtime admin plugin output", async () => {
    const page = await AdminPage({ runtime: createRuntime(), path: "/" })
    const html = renderToStaticMarkup(page)

    expect(html).toContain("Overview")
    expect(html).toContain("href=\"/admin\"")
  })

  it("renders runtime-contributed page content, title, and navigation", async () => {
    const page = await AdminPage({ runtime: createRuntime(), path: "reports" })
    const html = renderToStaticMarkup(page)

    expect(html).toContain("Reports page content")
    expect(html).toContain("<h1 class=\"text-2xl font-semibold tracking-tight\">Reports</h1>")
    expect(html).toContain("href=\"/admin/reports\"")
    expect(html).toContain("aria-current=\"page\"")
  })

  it("uses Next.js notFound for unknown paths after the server role check", async () => {
    const runtime = createRuntime()

    await expect(AdminPage({ runtime, path: "missing" })).rejects.toThrow("NEXT_NOT_FOUND")
    expect(runtime.auth.api.getSession).toHaveBeenCalledTimes(1)
  })

  it("fails clearly when neither the runtime nor app supplies registered pages", async () => {
    await expect(AdminPage({ runtime: createRuntime("admin", false) })).rejects.toThrow(
      "AdminPage requires registered admin pages.",
    )
  })

  it("redirects anonymous visitors before resolving a page", async () => {
    const runtime = createRuntime()
    runtime.auth.api.getSession = vi.fn(async () => null)

    await expect(AdminPage({ runtime, path: "reports", signInPath: "/login" })).rejects.toThrow("NEXT_REDIRECT:/login")
  })

  it("denies a signed-in non-admin before rendering a contributed page", async () => {
    const page = await AdminPage({ runtime: createRuntime("user"), path: "reports" })
    const html = renderToStaticMarkup(page)

    expect(html).toContain("Admin access required")
    expect(html).not.toContain("Reports page content")
  })

  it("uses one supplied session read and passes dynamic params to the registered page", async () => {
    const component = vi.fn(({ params }: { params: Readonly<Record<string, string | string[]>> }) => (
      <p>{params.registryItemId}</p>
    ))
    const registration = admin({ pages: [
      { path: "design-system/:itemId/:registryItemId", title: "Edit", component },
    ] })
    const pages = registration.definition.handler(
      registration.definition.args.parse(registration.args),
    ).pages
    const getSession = vi.fn(async () => ({
      session: { id: "session-1" },
      user: { id: "user-1", email: "admin@example.test", role: "admin" },
    }))

    const page = await AdminPage({
      pages,
      getSession,
      path: "design-system/components/card",
      renderLayout: ({ children }) => children,
    })

    expect(renderToStaticMarkup(page)).toContain("card")
    expect(getSession).toHaveBeenCalledTimes(1)
    expect(component.mock.calls[0]?.[0]).toMatchObject({
      params: { itemId: "components", registryItemId: "card" },
    })
  })

  it("preserves hidden non-admin denial for the product integration", async () => {
    await expect(AdminPage({
      runtime: createRuntime("user"),
      path: "reports",
      forbidden: "not-found",
    })).rejects.toThrow("NEXT_NOT_FOUND")
  })

  it("allows an app to preserve its exact legacy administrator role policy", async () => {
    await expect(AdminPage({
      runtime: createRuntime("user,admin"),
      path: "reports",
      isAdmin: (user) => user.role === "admin",
      forbidden: "not-found",
    })).rejects.toThrow("NEXT_NOT_FOUND")
  })

  it("renders a contributed page when its page-level authorization allows access", async () => {
    const authorize = vi.fn(async () => "allow" as const)
    const registration = admin({
      pages: [{ path: "reports", title: "Reports", component: ReportsPage, authorize }],
    })
    const output = registration.definition.handler(
      registration.definition.args.parse(registration.args),
    )
    const page = await AdminPage({
      runtime: createRuntime("admin", true, output.pages),
      path: "reports",
    })

    expect(renderToStaticMarkup(page)).toContain("Reports page content")
    expect(authorize).toHaveBeenCalledTimes(1)
  })

  it("denies page-level authorization without rendering contributed content", async () => {
    const authorize = vi.fn(async () => "forbidden" as const)
    const registration = admin({
      pages: [{ path: "reports", title: "Reports", component: ReportsPage, authorize }],
    })
    const output = registration.definition.handler(
      registration.definition.args.parse(registration.args),
    )
    const page = await AdminPage({
      runtime: createRuntime("admin", true, output.pages),
      path: "reports",
    })
    const html = renderToStaticMarkup(page)

    expect(html).toContain("Admin access required")
    expect(html).not.toContain("Reports page content")
    expect(authorize).toHaveBeenCalledTimes(1)
  })

  it("normalizes and resolves paths within the admin-owned config", () => {
    expect(normalizeAdminPath("/reports/")).toBe("reports")
    expect(resolveAdminPage(adminOutput.pages, "reports")?.title).toBe("Reports")
    const duplicate = admin({ pages: [{ path: "/", title: "Second overview", component: ReportsPage }] })
    expect(() => duplicate.definition.handler(duplicate.definition.args.parse(duplicate.args))).toThrow(
      "Duplicate admin page path: /",
    )
  })

  it("matches registered dynamic editor routes and supplies decoded path parameters", () => {
    const pages = createAdminPages({ pages: [
      { path: "design-system/:itemId/:registryItemId", title: "Edit", component: ReportsPage },
    ] })

    expect(matchAdminPage(pages, "design-system/components/card")).toEqual({
      page: pages[1],
      params: { itemId: "components", registryItemId: "card" },
    })
  })

  it("passes only serializable route props to registered Client Components", async () => {
    const registration = admin({ pages: [
      { path: "design-system/:itemId/:registryItemId", title: "Edit", component: ClientPage },
    ] })
    const pages = registration.definition.handler(
      registration.definition.args.parse(registration.args),
    ).pages
    const page = await AdminPage({
      pages,
      getSession: vi.fn(async () => ({
        session: { id: "session-1" },
        user: { id: "user-1", email: "admin@example.test", role: "admin" },
      })),
      path: "design-system/components/card",
      renderLayout: ({ children }) => children,
    })

    const html = renderToStaticMarkup(page)
    expect(html).toContain('data-props="params"')
    expect(html).toContain("card")
  })

  it("rejects malformed or repeated dynamic parameter names at registration", () => {
    expect(() => createAdminPages({ pages: [
      { path: "design-system/:itemId/:itemId", title: "Invalid", component: ReportsPage },
    ] })).toThrow("Invalid admin page parameter in path")
    expect(() => createAdminPages({ pages: [
      { path: "design-system/:bad-name", title: "Invalid", component: ReportsPage },
    ] })).toThrow("Invalid admin page parameter in path")
  })
})
