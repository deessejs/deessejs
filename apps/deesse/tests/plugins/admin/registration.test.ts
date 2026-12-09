import { describe, expect, it } from "vitest"
import {
  admin,
  createAdminPages,
  matchAdminPage,
  normalizeAdminPath,
  resolveAdminPage,
} from "../../../src/plugins/admin/index.js"

const EmptyPage = () => null

describe("Admin page registration", () => {
  it("normalizes and resolves paths within the admin-owned config", () => {
    const registration = admin({
      pages: [{ path: "/reports/", title: "Reports", component: EmptyPage }],
    })
    const pages = registration.definition.handler(
      registration.definition.args.parse(registration.args),
    ).pages

    expect(normalizeAdminPath("/reports/")).toBe("reports")
    expect(resolveAdminPage(pages, "reports")?.title).toBe("Reports")
    const duplicate = admin({
      pages: [{ path: "/", title: "Second overview", component: EmptyPage }],
    })
    expect(() => duplicate.definition.handler(duplicate.definition.args.parse(duplicate.args))).toThrow(
      "Duplicate admin page path: /",
    )
  })

  it("matches registered dynamic editor routes and supplies decoded path parameters", () => {
    const pages = createAdminPages({ pages: [
      { path: "design-system/:itemId/:registryItemId", title: "Edit", component: EmptyPage },
    ] })

    expect(matchAdminPage(pages, "design-system/components/card")).toEqual({
      page: pages[1],
      params: { itemId: "components", registryItemId: "card" },
    })
  })

  it("rejects malformed or repeated dynamic parameter names at registration", () => {
    expect(() => createAdminPages({ pages: [
      { path: "design-system/:itemId/:itemId", title: "Invalid", component: EmptyPage },
    ] })).toThrow("Invalid admin page parameter in path")
    expect(() => createAdminPages({ pages: [
      { path: "design-system/:bad-name", title: "Invalid", component: EmptyPage },
    ] })).toThrow("Invalid admin page parameter in path")
  })
})
