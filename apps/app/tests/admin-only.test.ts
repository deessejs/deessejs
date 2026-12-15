import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"

import { AdminOnly } from "@/components/admin/admin-only.tsx"

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND")
  },
}))

afterEach(() => {
  vi.resetAllMocks()
})

describe("AdminOnly", () => {
  it("renders children for the current global admin without emphasis by default", async () => {
    const markup = renderToStaticMarkup(
      await AdminOnly({
        isAdmin: true,
        children: createElement("span", null, "Admin tools"),
      })
    )

    expect(markup).toContain("Admin tools")
    expect(markup).not.toContain('data-slot="badge"')
  })

  it("hides children for a non-admin by default", async () => {
    const markup = renderToStaticMarkup(
      await AdminOnly({
        isAdmin: false,
        children: createElement("span", null, "Admin tools"),
      })
    )

    expect(markup).toBe("")
  })

  it("calls mocked Next notFound for explicit page mode", async () => {
    await expect(
      AdminOnly({
        isAdmin: false,
        children: createElement("main", null, "Private page"),
        unauthorized: "notFound",
      })
    ).rejects.toThrow("NEXT_NOT_FOUND")
  })

  it("adds a discreet accessible badge only when emphasized", async () => {
    const markup = renderToStaticMarkup(
      await AdminOnly({
        isAdmin: true,
        children: createElement("span", null, "Admin tools"),
        emphasize: true,
      })
    )

    expect(markup).toContain("Admin tools")
    expect(markup).toContain('data-slot="badge"')
    expect(markup).toContain(">Admin</span>")
  })
})
