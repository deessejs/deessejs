import { describe, expect, it } from "vitest"

import type { TemplateV1 } from "@workspace/contracts/v1"
import {
  getTemplateImageUrl,
  searchTemplates,
  splitTemplatesByImage,
} from "../../src/lib/templates/catalog.js"
import {
  filterTemplates,
  resolveTemplateFilter,
} from "../../src/lib/template-filters.js"

const template = (
  slug: string,
  options: Partial<TemplateV1> = {}
): TemplateV1 => ({
  slug,
  name: `${slug} template`,
  description: "",
  license: "MIT",
  category: "saas",
  labels: [],
  ...options,
})

describe("template image groups", () => {
  it("keeps image and imageless relative order in separate groups", () => {
    const firstNoImage = template("first-no-image")
    const firstImage = template("first-image", {
      image: "https://example.test/first.png",
    })
    const secondImage = template("second-image", {
      previewImageUrl: "https://example.test/second.png",
    })
    const secondNoImage = template("second-no-image", { image: "   " })

    expect(
      splitTemplatesByImage([
        firstNoImage,
        firstImage,
        secondImage,
        secondNoImage,
      ])
    ).toEqual({
      withImage: [firstImage, secondImage],
      withoutImage: [firstNoImage, secondNoImage],
    })
  })

  it("keeps an all-image catalogue in one ordered group", () => {
    const first = template("first", { image: "https://example.test/1.png" })
    const second = template("second", {
      previewImageUrl: "https://example.test/2.png",
    })

    expect(splitTemplatesByImage([first, second])).toEqual({
      withImage: [first, second],
      withoutImage: [],
    })
  })

  it("keeps an imageless-only catalogue in the trailing group", () => {
    const rows = [template("first"), template("second")]

    expect(splitTemplatesByImage(rows)).toEqual({
      withImage: [],
      withoutImage: rows,
    })
  })

  it("returns empty groups for an empty or filtered catalogue", () => {
    const rows = [
      template("saas-starter"),
      template("docs-starter", { category: "docs" }),
    ]
    const filtered = filterTemplates(
      rows,
      resolveTemplateFilter({ type: "ai" })
    )

    expect(splitTemplatesByImage([])).toEqual({
      withImage: [],
      withoutImage: [],
    })
    expect(splitTemplatesByImage(filtered)).toEqual({
      withImage: [],
      withoutImage: [],
    })
  })

  it("searches before grouping and falls back from blank preview URLs", () => {
    const image = template("match-image", {
      image: "https://example.test/fallback.png",
      previewImageUrl: " ",
      labels: ["needle"],
    })
    const noImage = template("match-no-image", { description: "needle" })
    const excluded = template("other", {
      image: "https://example.test/other.png",
    })
    const searched = searchTemplates([noImage, excluded, image], " needle ")

    expect(searched).toEqual([noImage, image])
    expect(getTemplateImageUrl(image)).toBe("https://example.test/fallback.png")
    expect(splitTemplatesByImage(searched)).toEqual({
      withImage: [image],
      withoutImage: [noImage],
    })
  })
})
