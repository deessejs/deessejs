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

describe("Neon server configuration", () => {
  it("accepts documented Neon region identifiers", () => {
    for (const region of ["aws-us-east-2", "aws-eu-central-1", "azure-eastus2"]) {
      expect(
        serverSchema.safeParse({ NODE_ENV: "test", NEON_DEFAULT_REGION: region }).success
      ).toBe(true)
    }
  })

  it("rejects malformed Neon region identifiers", () => {
    for (const region of ["", "AWS-us-east-2", "aws--east-2", "aws/us-east-2", "us-east-2"]) {
      expect(
        serverSchema.safeParse({ NODE_ENV: "test", NEON_DEFAULT_REGION: region }).success
      ).toBe(false)
    }
  })

  it("accepts 32-byte Base64 and 64-character hexadecimal encryption keys", () => {
    const bytes = Buffer.alloc(32, 7)
    for (const key of [bytes.toString("base64"), bytes.toString("hex")]) {
      expect(
        serverSchema.safeParse({ NODE_ENV: "test", NEON_DATABASE_ENCRYPTION_KEY: key }).success
      ).toBe(true)
    }
  })

  it("rejects encryption keys that do not encode exactly 32 bytes", () => {
    for (const key of [Buffer.alloc(31, 7).toString("base64"), "g".repeat(64), "aabb"]) {
      expect(
        serverSchema.safeParse({ NODE_ENV: "test", NEON_DATABASE_ENCRYPTION_KEY: key }).success
      ).toBe(false)
    }
  })
})
