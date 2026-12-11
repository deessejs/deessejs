import { createElement, type ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: ReactNode
  }) => createElement("a", { href, ...props }, children),
}))
vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => createElement("img", props),
}))
vi.mock("@workspace/ui/components/card", () => ({
  Card: ({
    children,
    className,
  }: {
    children: ReactNode
    className?: string
  }) => createElement("div", { className }, children),
}))
vi.mock("@workspace/ui/components/badge", () => ({
  Badge: ({ children }: { children: ReactNode }) =>
    createElement("span", null, children),
}))
vi.mock("@workspace/ui/lib/utils", () => ({
  cn: (...classes: Array<string | undefined>) =>
    classes.filter(Boolean).join(" "),
}))
vi.mock("../../src/components/templates/template-labels.js", () => ({
  TemplateLabels: () => createElement("div"),
}))
vi.mock("../../src/components/templates/template-pro-badge.js", () => ({
  TemplateProBadge: () => null,
}))

import { TemplateCard } from "../../src/components/templates/template-card.js"
import { TemplateHeroPreview } from "../../src/components/templates/template-detail-sections.js"
import type { TemplateV1 } from "@workspace/contracts/v1"

const template = (options: Partial<TemplateV1> = {}): TemplateV1 => ({
  slug: "synthetic-starter",
  name: "Synthetic Starter",
  description: "A synthetic template for rendering checks.",
  license: "MIT",
  category: "saas",
  labels: ["nextjs"],
  ...options,
})

describe("TemplateCard without an image", () => {
  it("keeps essential content and keyboard-accessible detail navigation", () => {
    const markup = renderToStaticMarkup(
      createElement(TemplateCard, { template: template() })
    )

    expect(markup).toContain('<a href="/templates/synthetic-starter"')
    expect(markup).toContain('aria-label="View Synthetic Starter template"')
    expect(markup).toContain("Synthetic Starter")
    expect(markup).toContain("A synthetic template for rendering checks.")
    expect(markup).toContain("saas")
    expect(markup).not.toContain("<img")
    expect(markup).not.toContain("aspect-video")
    expect(markup).not.toContain("bg-muted/40")
  })

  it("renders an actual image when the template has one", () => {
    const markup = renderToStaticMarkup(
      createElement(TemplateCard, {
        template: template({ image: "https://example.test/preview.png" }),
      })
    )

    expect(markup).toContain("<img")
    expect(markup).toContain("https://example.test/preview.png")
  })

  it("keeps the existing detail preview free of a broken image", () => {
    const markup = renderToStaticMarkup(
      createElement(TemplateHeroPreview, { template: template() })
    )

    expect(markup).not.toContain("<img")
  })
})
