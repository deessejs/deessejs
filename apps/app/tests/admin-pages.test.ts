import { describe, expect, it } from "vitest"
import { matchAdminPage } from "deesse/plugins/admin"
import { adminPages } from "../lib/admin-pages"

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
    ["/admin/design-system/components/card", "design-system/:itemId/:registryItemId"],
    ["/admin/feature-flags", "feature-flags"],
    ["/admin/playbook", "playbook"],
    ["/admin/project-inquiries", "project-inquiries"],
    ["/admin/templates", "templates"],
    ["/admin/templates/submissions", "templates/submissions"],
  ])("maps %s to the registered page pattern", (url, expectedPattern) => {
    expect(matchAdminPage(adminPages, url.replace(/^\/admin\/?/, ""))?.page.path)
      .toBe(expectedPattern)
  })

  it("passes the latest Design System registry editor parameters", () => {
    const match = matchAdminPage(adminPages, "design-system/sections/hero")
    expect(match?.params).toEqual({ itemId: "sections", registryItemId: "hero" })
  })
})
