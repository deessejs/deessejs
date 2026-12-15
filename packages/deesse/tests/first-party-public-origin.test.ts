import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@workspace/database", async () => {
  const { drizzle } = await import("drizzle-orm/postgres-js")
  const schema = await import("@workspace/database/schema")
  return { db: drizzle.mock({ schema }) }
})

// The first-party public origin is the validated API_BASE_URL, so the issuer
// matches the origin staging derived from the schema default when it is unset.
const DEFAULT_ISSUER = "http://localhost:3001/api/v1/auth"

describe("first-party public origin", () => {
  let originalApiBaseUrl: string | undefined

  beforeEach(() => {
    originalApiBaseUrl = process.env.API_BASE_URL
  })

  afterEach(() => {
    if (originalApiBaseUrl === undefined) delete process.env.API_BASE_URL
    else process.env.API_BASE_URL = originalApiBaseUrl
    vi.resetModules()
  })

  it("uses the schema default when API_BASE_URL is unset", async () => {
    delete process.env.API_BASE_URL
    const { deesse } = await import("../src/index.js")

    expect(deesse.issuer).toBe(DEFAULT_ISSUER)
  }, 30_000)

  it("uses the schema default when API_BASE_URL is empty", async () => {
    process.env.API_BASE_URL = ""
    const { deesse } = await import("../src/index.js")

    expect(deesse.issuer).toBe(DEFAULT_ISSUER)
  }, 30_000)

  it("uses an explicit valid API_BASE_URL as the issuer origin", async () => {
    process.env.API_BASE_URL = "https://api.example.test"
    const { deesse } = await import("../src/index.js")

    expect(deesse.issuer).toBe("https://api.example.test/api/v1/auth")
  }, 30_000)

  it("rejects an invalid API_BASE_URL during configuration import", async () => {
    process.env.API_BASE_URL = "not a url"

    await expect(import("../src/index.js")).rejects.toThrow()
  }, 30_000)
})
