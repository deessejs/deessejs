import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { ButtonShowcase } from "@workspace/content/registry/specimens/button-showcase"
import { HeroSection } from "@workspace/content/registry/specimens/hero-section"
import { Gtgg } from "@workspace/content/registry/specimens/gtgg"

describe("isolated static catalogue specimens", () => {
  it("renders the canonical Button showcase with visible actions", () => {
    const markup = renderToStaticMarkup(createElement(ButtonShowcase))

    expect(markup).toContain("Get started")
    expect(markup).toContain("View documentation")
    expect(markup).toContain("<button")
  })

  it("renders the canonical Hero section with its heading and action", () => {
    const markup = renderToStaticMarkup(createElement(HeroSection))

    expect(markup).toContain("A clear starting point for your next project")
    expect(markup).toContain("<h1")
    expect(markup).toContain("Get started")
    expect(markup).toContain("<button")
  })

  it("renders the verified published Gtgg component", () => {
    const markup = renderToStaticMarkup(createElement(Gtgg))

    expect(markup).toContain(">Gtgg</button>")
    expect(markup).toContain("bg-primary")
  })
})
