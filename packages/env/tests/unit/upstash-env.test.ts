import { describe, expect, it } from "vitest"
import { serverSchema } from "../../src/schema.js"

describe("Upstash server configuration", () => {
  it("allows local configuration to be omitted", () => {
    expect(serverSchema.safeParse({ NODE_ENV: "test" }).success).toBe(true)
  })

  it("requires URL and token to be configured together", () => {
    const result = serverSchema.safeParse({
      NODE_ENV: "test",
      UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.some((issue) => /configured together/.test(issue.message))).toBe(true)
    }
  })

  it("requires HTTPS URLs", () => {
    expect(
      serverSchema.safeParse({
        NODE_ENV: "test",
        UPSTASH_REDIS_REST_URL: "http://example.upstash.io",
        UPSTASH_REDIS_REST_TOKEN: "token",
      }).success,
    ).toBe(false)
  })

  it("allows production schemas for services that do not compose the cache", () => {
    const result = serverSchema.safeParse({
      NODE_ENV: "production",
      DATABASE_URL: "postgres://user:pass@localhost:5432/db",
      BETTER_AUTH_SECRET: "a-secure-secret-long-enough-for-production",
      MCP_RESOURCE_URL: "https://app.deessejs.com/api/v1/mcp",
      PARENT_DOMAIN: "deessejs.com",
      RESEND_PLAYBOOK_TOPIC_ID: "topic",
    })
    expect(result.success).toBe(true)
  })
})
