import { describe, expect, it } from "vitest"
import { Readable } from "node:stream"
import { ObjectNotFoundError } from "@workspace/storage"
import { createBlockProjectionAdapter, createPublicProjectionObjectPort, createTemplateProjectionAdapter, projectPublicBlockMetadata } from "../src/public-projections/index.js"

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

  it("returns null for the storage port's not-found signal", async () => {
    const adapter = createTemplateProjectionAdapter(createPublicProjectionObjectPort({
      async getObject() { throw new ObjectNotFoundError() },
      async putObject() {},
    }))
    await expect(adapter.read("a".repeat(64))).resolves.toBeNull()
  })

  it("reads a valid stored projection through the existing storage port", async () => {
    const fixture = memoryPort()
    const source = createTemplateProjectionAdapter(fixture.port)
    const entry = { slug: "starter", name: "Starter", description: "", owner: null, repo: null, license: "MIT", category: "saas", labels: [], access: "free" as const, sourceType: "github" as const, updatedAt: null, stars: null }
    const published = await source.publish([entry])
    const bytes = fixture.objects.get(published.key)
    if (!bytes) throw new Error("Expected the fixture projection to exist")
    const storagePort = createPublicProjectionObjectPort({
      async getObject() { return { body: Readable.from([bytes]) } },
      async putObject() {},
    })
    await expect(createTemplateProjectionAdapter(storagePort).read(published.revision)).resolves.toEqual([entry])
  })

  it.each([
    Object.assign(new Error("access denied"), { name: "AccessDenied", $metadata: { httpStatusCode: 403 } }),
    Object.assign(new Error("request timed out"), { name: "TimeoutError", $metadata: { httpStatusCode: 503 } }),
  ])(
    "propagates non-not-found storage failures: %s",
    async (error) => {
      const adapter = createTemplateProjectionAdapter(createPublicProjectionObjectPort({
        async getObject() { throw error },
        async putObject() {},
      }))
      await expect(adapter.read("a".repeat(64))).rejects.toBe(error)
    },
  )

  it("uses a separate block namespace and rejects tampered bytes", async () => {
    const fixture = memoryPort()
    const adapter = createBlockProjectionAdapter(fixture.port)
    const entry = { owner: { type: "official" as const }, slug: "hero", name: "Hero", description: "", category: "hero", access: "paid" as const }
    const published = await adapter.publish([entry])
    expect(published.key).toContain("/blocks/")
    fixture.objects.set(published.key, new TextEncoder().encode("{}"))
    await expect(adapter.read(published.revision)).rejects.toThrow()
  })

  it("projects approved current official and community blocks, including paid metadata", () => {
    const input = { ownerType: "platform" as const, organizationSlug: null, reviewStatus: "approved" as const, publicationState: "current" as const, access: "paid" as const, slug: "pro", name: "Pro block", description: "", category: "hero" }
    expect(projectPublicBlockMetadata(input)?.access).toBe("paid")
    const community = projectPublicBlockMetadata({ ...input, ownerType: "organization", organizationSlug: "acme-team" })
    expect(community?.owner).toEqual({ type: "community", organizationSlug: "acme-team" })
    expect(projectPublicBlockMetadata({ ...input, ownerType: "organization", organizationSlug: null })).toBeNull()
    expect(projectPublicBlockMetadata({ ...input, ownerType: "organization", organizationSlug: "invalid slug" })).toBeNull()
    expect(projectPublicBlockMetadata({ ...input, reviewStatus: "pending" })).toBeNull()
    expect(projectPublicBlockMetadata({ ...input, reviewStatus: "rejected" })).toBeNull()
    expect(projectPublicBlockMetadata({ ...input, publicationState: "private" })).toBeNull()
    expect(projectPublicBlockMetadata({ ...input, publicationState: "superseded" })).toBeNull()
  })
})
