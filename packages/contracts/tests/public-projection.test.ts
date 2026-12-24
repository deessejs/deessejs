import { describe, expect, it } from "vitest"
import { PublicBlockProjectionV1, PublicTemplateProjectionV1, PublicProjectionEnvelopeV1 } from "../src/v1/public-projection.js"

describe("public projection contracts", () => {
  it("strips unrecognized template fields, including database and media locators", () => {
    const result = PublicTemplateProjectionV1.parse({
      slug: "starter", name: "Starter", description: "", owner: null, repo: null,
      license: "MIT", category: "saas", labels: [], access: "free", sourceType: "github",
      updatedAt: null, stars: null, imageObjectId: "private-id", previewUrl: "https://signed.invalid/x",
    })
    expect(result).not.toHaveProperty("imageObjectId")
    expect(result).not.toHaveProperty("previewUrl")
  })

  it("allows discovery metadata for either official access tier without exposing artifact fields", () => {
    const result = PublicBlockProjectionV1.parse({ owner: { type: "official" }, slug: "hero", name: "Hero", description: "", category: "hero", access: "paid", descriptor: {}, sourceCommit: "secret" })
    expect(result.access).toBe("paid")
    expect(result).not.toHaveProperty("descriptor")
    expect(result).not.toHaveProperty("sourceCommit")
  })

  it("validates community owner slugs and redacts private fields", () => {
    const result = PublicBlockProjectionV1.parse({ owner: { type: "community", organizationSlug: "acme-team" }, slug: "hero", name: "Hero", description: "", category: "hero", access: "paid", id: "private-id", descriptor: {} })
    expect(result.owner).toEqual({ type: "community", organizationSlug: "acme-team" })
    expect(result).not.toHaveProperty("id")
    expect(result).not.toHaveProperty("descriptor")
    expect(() => PublicBlockProjectionV1.parse({ owner: { type: "community", organizationSlug: "Bad Slug" }, slug: "hero", name: "Hero", description: "", category: "hero", access: "free" })).toThrow()
  })

  it("rejects an unsupported envelope version", () => {
    expect(() => PublicProjectionEnvelopeV1.parse({ format: "deessejs.public-projection", version: 2, resource: "blocks", revision: "a".repeat(64), tag: "b".repeat(64), entries: [] })).toThrow()
  })
})
