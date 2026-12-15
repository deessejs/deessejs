import { describe, expect, it, vi } from "vitest"
import { AdminPage } from "deesse/plugins/admin/next"
import { matchAdminPage } from "deesse/plugins/admin"
import Page from "../app/(protected)/admin/[[...adminPath]]/page"
import { AdminLayout } from "@/components/admin/admin-layout"
import { AccountNavUserClient } from "@/app/(protected)/client"
import { adminPages } from "../lib/admin-pages"
import { getServerSession, isAdministrator } from "../lib/admin-auth"

vi.mock("deesse/plugins/admin/next", () => ({ AdminPage: vi.fn() }))
vi.mock("@/components/admin/admin-layout", () => ({ AdminLayout: () => null }))
vi.mock("next/headers", () => ({
  headers: vi.fn(),
  cookies: vi.fn(async () => ({ get: () => undefined })),
}))
vi.mock("@/lib/app-config", () => ({ APP_URL: "https://app.deessejs.com" }))
vi.mock("@/app/(protected)/client", () => ({
  AccountNavUserClient: () => null,
}))

describe("registered product Admin pages", () => {
  it("retains every staging Admin page route in Deesse registration", () => {
    expect(adminPages.map(({ path }) => path)).toEqual([
      "",
      "home",
      "blocks",
      "blocks/submissions",
      "design-system",
      "design-system/new",
      "design-system/:itemId",
      "design-system/:itemId/new",
      "design-system/:itemId/:registryItemId",
      "feature-flags",
      "playbook",
      "project-inquiries",
      "templates",
      "templates/submissions",
    ])
  })

  it.each([
    ["/admin", ""],
    ["/admin/home", "home"],
    ["/admin/blocks", "blocks"],
    ["/admin/blocks/submissions", "blocks/submissions"],
    ["/admin/design-system", "design-system"],
    ["/admin/design-system/new", "design-system/new"],
    ["/admin/design-system/components", "design-system/:itemId"],
    ["/admin/design-system/sections/new", "design-system/:itemId/new"],
    [
      "/admin/design-system/components/card",
      "design-system/:itemId/:registryItemId",
    ],
    ["/admin/feature-flags", "feature-flags"],
    ["/admin/playbook", "playbook"],
    ["/admin/project-inquiries", "project-inquiries"],
    ["/admin/templates", "templates"],
    ["/admin/templates/submissions", "templates/submissions"],
  ])("maps %s to the registered page pattern", (url, expectedPattern) => {
    expect(
      matchAdminPage(adminPages, url.replace(/^\/admin\/?/, ""))?.page.path
    ).toBe(expectedPattern)
  })

  it("passes the latest Design System registry editor parameters", () => {
    const match = matchAdminPage(adminPages, "design-system/sections/hero")
    expect(match?.params).toEqual({
      itemId: "sections",
      registryItemId: "hero",
    })
  })
})

describe("product Admin page wiring", () => {
  it("passes the registered pages, the session source and the exact admin predicate to the framework page", async () => {
    const element = await Page({
      params: Promise.resolve({ adminPath: ["home"] }),
    })

    expect(element.type).toBe(AdminPage)
    expect(element.props.path).toBe("home")
    expect(element.props.pages).toBe(adminPages)
    expect(element.props.getSession).toBe(getServerSession)
    expect(element.props.isAdmin).toBe(isAdministrator)
    expect(element.props.isAdmin({ role: "admin" })).toBe(true)
    expect(element.props.isAdmin({ role: "user,admin" })).toBe(false)
    expect(element.props.isAdmin({ role: "user" })).toBe(false)
  })

  it("renders the account menu with sign-out in the admin sidebar", async () => {
    const element = await Page({
      params: Promise.resolve({ adminPath: ["home"] }),
    })
    const layout = element.props.renderLayout({ children: null })

    expect(layout.type).toBe(AdminLayout)
    expect(layout.props.account.type).toBe(AccountNavUserClient)
  })

  it("redirects anonymous visitors to sign-in and answers forbidden users with not-found", async () => {
    const element = await Page({ params: Promise.resolve({ adminPath: [] }) })

    expect(element.props.signInPath).toBe("/login?redirect=%2Fadmin%2Fhome")
    expect(element.props.forbidden).toBe("not-found")
  })
})
