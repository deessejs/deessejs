import { describe, expect, it } from "vitest"
import { createKeyspace, hashIdentifier } from "../src/keys.js"

describe("cache key helpers", () => {
  it("includes application, environment, purpose, and scope", () => {
    const keyspace = createKeyspace("preview")
    expect(keyspace.cacheKey("catalog", "popular")).toBe(
      "deessejs:preview:cache:catalog:popular",
    )
    expect(keyspace.rateLimitPrefix("http:version")).toBe(
      "deessejs:preview:ratelimit:http:version",
    )
  })

  it("HMACs identifiers with purpose separation", () => {
    const ip = "203.0.113.8"
    const first = hashIdentifier("secret", "http:version", ip)
    expect(first).not.toContain(ip)
    expect(first).toHaveLength(64)
    expect(hashIdentifier("secret", "other", ip)).not.toBe(first)
    expect(hashIdentifier("another-secret", "http:version", ip)).not.toBe(first)
  })

  it("rejects unsafe namespace segments", () => {
    expect(() => createKeyspace("test").cacheKey("personal data", "id")).toThrow(
      /safe identifiers/,
    )
  })
})
