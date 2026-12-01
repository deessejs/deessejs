import type { Redis } from "@upstash/redis"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createRateLimiterFactory } from "../src/rate-limit.js"

const fake = vi.hoisted(() => ({
  behavior: "allow" as "allow" | "throw" | "timeout",
  counts: new Map<string, number>(),
  options: [] as Array<Record<string, unknown>>,
}))

vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static readonly fixedWindow = vi.fn((limit: number, interval: string) => ({
      limit,
      interval,
    }))

    options: Record<string, unknown>

    constructor(options: Record<string, unknown>) {
      this.options = options
      fake.options.push(options)
    }

    async limit(identifier: string) {
      if (fake.behavior === "throw") throw new Error("connection failed")
      const key = `${String(this.options.prefix)}:${identifier}`
      const count = (fake.counts.get(key) ?? 0) + 1
      fake.counts.set(key, count)
      if (fake.behavior === "timeout") {
        return { success: true, limit: 2, remaining: 1, reset: 2_000, reason: "timeout" }
      }
      return { success: count <= 2, limit: 2, remaining: Math.max(0, 2 - count), reset: 2_000 }
    }
  },
}))

describe("Upstash rate-limit factory", () => {
  const redis = {} as Redis

  beforeEach(() => {
    fake.behavior = "allow"
    fake.counts.clear()
    fake.options.length = 0
  })

  it("shares fixed-window counters across limiter instances and isolates scopes", async () => {
    const first = createRateLimiterFactory(redis, "test", "secret")
    const second = createRateLimiterFactory(redis, "test", "secret")
    const policy = { scope: "orpc:ip", limit: 2, windowSeconds: 60 }

    await expect(first.limit(policy, "203.0.113.8")).resolves.toMatchObject({ allowed: true })
    await expect(second.limit(policy, "203.0.113.8")).resolves.toMatchObject({ allowed: true })
    await expect(first.limit(policy, "203.0.113.8")).resolves.toMatchObject({ allowed: false })
    await expect(
      first.limit({ ...policy, scope: "http:version" }, "203.0.113.8"),
    ).resolves.toMatchObject({ allowed: true })

    expect(fake.options[0]).toMatchObject({
      prefix: "deessejs:test:ratelimit:orpc:ip",
      analytics: false,
      timeout: 1_000,
    })
  })

  it("fails open on the SDK timeout result", async () => {
    fake.behavior = "timeout"
    const limiter = createRateLimiterFactory(redis, "test", "secret")
    await expect(
      limiter.limit({ scope: "http:version", limit: 10, windowSeconds: 60 }, "ip"),
    ).resolves.toMatchObject({ allowed: true, degraded: "timeout", remaining: 10 })
  })

  it("fails open on provider errors without returning identifiers", async () => {
    fake.behavior = "throw"
    const limiter = createRateLimiterFactory(redis, "test", "secret")
    const result = await limiter.limit(
      { scope: "orpc:ip", limit: 5, windowSeconds: 60 },
      "private-ip",
    )

    expect(result).toMatchObject({ allowed: true, degraded: "provider-error", remaining: 5 })
    expect(JSON.stringify(result)).not.toContain("private-ip")
  })

  it("rejects invalid limits before attempting an Upstash call", async () => {
    const limiter = createRateLimiterFactory(redis, "test", "secret")
    await expect(
      limiter.limit({ scope: "orpc:ip", limit: 0, windowSeconds: 60 }, "ip"),
    ).rejects.toThrow(RangeError)
    expect(fake.options).toHaveLength(0)
  })
})
