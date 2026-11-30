import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

vi.mock("../../src/components/templates/template-readme.js", () => ({
  TemplateReadme: () => null,
}))

import { TemplateCard } from "../../src/components/templates/template-card.js"
import { TemplateDetail } from "../../src/components/templates/template-detail.js"
import type { CatalogTemplate } from "../../src/lib/templates/catalog.js"

const template = (access: "free" | "paid"): CatalogTemplate => ({
  slug: "saas-starter",
  name: "SaaS Starter",
  description: "A starter for SaaS products.",
  license: "MIT",
  category: "saas",
  labels: ["nextjs"],
  access,
  owner: "deessejs",
  repo: "saas-starter",
  cloneUrl: "https://github.com/deessejs/saas-starter",
})

describe("paid template presentation", () => {
  it("shows paid access on public cards while leaving free cards unmarked", () => {
    const paidCard = renderToStaticMarkup(
      createElement(TemplateCard, { template: template("paid") })
    )
    const freeCard = renderToStaticMarkup(
      createElement(TemplateCard, { template: template("free") })
    )

    expect(paidCard).toContain(">Pro</span>")
    expect(freeCard).not.toContain(">Pro</span>")
  })

  it("shows paid access and CLI requirements on the public detail page", () => {
    const paidDetail = renderToStaticMarkup(
      createElement(TemplateDetail, { template: template("paid") })
    )
    const freeDetail = renderToStaticMarkup(
      createElement(TemplateDetail, { template: template("free") })
    )

    expect(paidDetail).toContain(">Pro</span>")
    expect(paidDetail).toContain("authenticated CLI session")
    expect(paidDetail).toContain("active organization")
    expect(paidDetail).toContain("assigned Pro seat")
    expect(freeDetail).not.toContain(">Pro</span>")
  })
})
