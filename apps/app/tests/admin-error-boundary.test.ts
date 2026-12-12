import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const pathname = vi.hoisted(() => ({ value: "/admin/home" }))

vi.mock("next/navigation", () => ({
  usePathname: () => pathname.value,
}))

import TemplatesError from "../app/(protected)/admin/[[...adminPath]]/error"

describe("registered Admin error boundary", () => {
  beforeEach(() => {
    pathname.value = "/admin/home"
  })

  it("renders the general Admin failure and recovery action", () => {
    const markup = renderToStaticMarkup(
      createElement(TemplatesError, { reset: vi.fn() }),
    )

    expect(markup).toContain("Administration could not be loaded")
    expect(markup).toContain("Try again in a moment.")
    expect(markup).toContain("Try again")
  })

  it("renders the template-specific failure for Admin template routes", () => {
    pathname.value = "/admin/templates/submissions"
    const markup = renderToStaticMarkup(
      createElement(TemplatesError, { reset: vi.fn() }),
    )

    expect(markup).toContain("Templates could not be loaded")
    expect(markup).toContain("Try again")
  })
})
