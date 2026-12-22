import { describe, expect, it } from "vitest"
import { createBlockProjectionAdapter, createTemplateProjectionAdapter, projectOfficialBlockMetadata } from "../src/public-projections/index.js"

function memoryPort() {
  const objects = new Map<string, Uint8Array>()
  return {
    objects,
    port: {
      async read(key: string) { return objects.get(key) ?? null },
      async write(input: { key: string; bytes: Uint8Array }) { objects.set(input.key, input.bytes) },
    },
  }
}

describe("public projection adapters", () => {
  it("writes canonical immutable template bytes and reads them by revision", async () => {
    const fixture = memoryPort()
    const adapter = createTemplateProjectionAdapter(fixture.port)
    const entry = { slug: "starter", name: "Starter", description: "", owner: null, repo: null, license: "MIT", category: "saas", labels: ["auth"], access: "free" as const, sourceType: "github" as const, updatedAt: null, stars: null }
    const published = await adapter.publish([{ ...entry, privateObjectId: "redacted" }])
    expect(published.key).toMatch(/^public-projections\/v1\/templates\/[a-f0-9]{64}\.json$/)
    expect(await adapter.read(published.revision)).toEqual([entry])
    expect(new TextDecoder().decode(fixture.objects.get(published.key))).not.toContain("privateObjectId")
    expect(await adapter.read("../invalid")).toBeNull()
  })

  it("uses a separate block namespace and rejects tampered bytes", async () => {
    const fixture = memoryPort()
    const adapter = createBlockProjectionAdapter(fixture.port)
    const entry = { owner: "official" as const, slug: "hero", name: "Hero", description: "", category: "hero", access: "paid" as const }
    const published = await adapter.publish([entry])
    expect(published.key).toContain("/blocks/")
    fixture.objects.set(published.key, new TextEncoder().encode("{}"))
    await expect(adapter.read(published.revision)).rejects.toThrow()
  })

  it("filters blocks to approved current official publications while allowing paid metadata", () => {
    const input = { ownerType: "platform" as const, organizationSlug: null, reviewStatus: "approved" as const, publicationState: "current" as const, access: "paid" as const, slug: "pro", name: "Pro block", description: "", category: "hero" }
    expect(projectOfficialBlockMetadata(input)?.access).toBe("paid")
    expect(projectOfficialBlockMetadata({ ...input, reviewStatus: "pending" })).toBeNull()
    expect(projectOfficialBlockMetadata({ ...input, ownerType: "organization", organizationSlug: "acme" })).toBeNull()
  })
})
