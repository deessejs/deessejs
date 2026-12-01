import { Hono } from "hono"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createApiRateLimiter } from "../../src/core/cache.js"
import { rateLimit } from "../../src/http/middleware/rate-limit.js"
import {
  checkEmailDedup,
  checkIdentifierLimit,
  checkIpLimit,
} from "../../src/orpc/middleware/rate-limit.js"

describe("shared rate limiting", () => {
  it("resolves the cache lazily when a request is checked", async () => {
    const rateLimit = vi.fn().mockResolvedValue({
      allowed: true,
      limit: 5,
      remaining: 4,
      resetAt: Date.now() + 60_000,
    })
    const resolveService = vi.fn(() => ({ rateLimit }))
    const lazyCheck = createApiRateLimiter(resolveService)

    expect(resolveService).not.toHaveBeenCalled()
    await lazyCheck({ scope: "orpc:test", limit: 5, windowSeconds: 60 }, "client")
    expect(resolveService).toHaveBeenCalledOnce()
    expect(rateLimit).toHaveBeenCalledOnce()
  })

  it("surfaces production configuration errors when a request resolves cache", async () => {
    const productionCheck = createApiRateLimiter(() => {
      throw new Error("production cache configuration is required")
    })

    await expect(
      productionCheck({ scope: "orpc:test", limit: 5, windowSeconds: 60 }, "client"),
    ).rejects.toThrow("production cache configuration is required")
  })

  it("uses the shared limiter with the supplied inquiry identifier and policy", async () => {
    const rateLimit = vi.fn().mockResolvedValue({
      allowed: true,
      limit: 5,
      remaining: 4,
      resetAt: Date.now() + 60 * 60_000,
    })

    await expect(
      checkIdentifierLimit(
        "person@example.com",
        5,
        60 * 60_000,
        "orpc:project-inquiries:email",
        rateLimit,
      ),
    ).resolves.toMatchObject({ allowed: true, remaining: 4 })
    expect(rateLimit).toHaveBeenCalledWith(
      {
        scope: "orpc:project-inquiries:email",
        limit: 5,
        windowSeconds: 3_600,
      },
      "person@example.com",
    )
  })

  let counts: Map<string, { count: number; resetAt: number }>
  let check: ReturnType<typeof createApiRateLimiter>

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-12-01T12:00:00.000Z"))
    counts = new Map()
    check = createApiRateLimiter({
      rateLimit: async (policy, identifier) => {
        const key = `${policy.scope}:${identifier}`
        const current = counts.get(key)
        const now = Date.now()
        const resetAt = current && current.resetAt > now
          ? current.resetAt
          : now + policy.windowSeconds * 1_000
        const count = current && current.resetAt > now ? current.count + 1 : 1
        counts.set(key, { count, resetAt })
        return {
          allowed: count <= policy.limit,
          limit: policy.limit,
          remaining: Math.max(0, policy.limit - count),
          resetAt,
        }
      },
    })
  })

  it("shares one scoped bucket between Hono middleware and oRPC checks", async () => {
    const app = new Hono()
    app.get("/limited", rateLimit(2, check, "test:cross-adapter"), (c) => c.text("ok"))

    const first = await app.request("/limited", {
      headers: { "x-real-ip": "203.0.113.8" },
    })
    const second = await app.request("/limited", {
      headers: { "x-real-ip": "203.0.113.8" },
    })
    const third = await checkIpLimit(
      "203.0.113.8",
      2,
      60_000,
      "test:cross-adapter",
      check,
    )

    expect(first.status).toBe(200)
    expect(first.headers.get("X-RateLimit-Limit")).toBe("2")
    expect(first.headers.get("X-RateLimit-Remaining")).toBe("1")
    expect(second.status).toBe(200)
    expect(third.allowed).toBe(false)
    expect(third.remaining).toBe(0)
  })

  it("expires the shared counter at the configured TTL", async () => {
    const app = new Hono()
    app.get("/limited", rateLimit(1, check, "test:expiry"), (c) => c.text("ok"))
    const request = () => app.request("/limited", {
      headers: { "x-real-ip": "203.0.113.9" },
    })

    expect((await request()).status).toBe(200)
    expect((await request()).status).toBe(429)
    await vi.advanceTimersByTimeAsync(60_000)
    expect((await request()).status).toBe(200)
    vi.useRealTimers()
  })

  it("fails open and logs provider degradation without the identifier", async () => {
    const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true)
    const degraded = createApiRateLimiter({
      rateLimit: async () => ({
        allowed: true,
        degraded: "provider-error",
        limit: 5,
        remaining: 5,
        resetAt: Date.now() + 60_000,
      }),
    })
    const result = await degraded(
      { scope: "orpc:ip", limit: 5, windowSeconds: 60 },
      "private-ip",
    )

    expect(result.allowed).toBe(true)
    expect(stderr.mock.calls.flat().join(" ")).toContain("rate_limit_degraded")
    expect(stderr.mock.calls.flat().join(" ")).not.toContain("private-ip")
    stderr.mockRestore()
    vi.useRealTimers()
  })

  it("uses atomic TTL markers and HMACs normalized email identifiers", async () => {
    const stored = new Map<string, string>()
    const cache = {
      get: async <T>(_purpose: string, key: string) =>
        (stored.get(key) as T | undefined) ?? null,
      setIfAbsent: async (
        _purpose: string,
        key: string,
        value: string,
        ttlSeconds: number,
      ) => {
        expect(ttlSeconds).toBe(60)
        if (stored.has(key)) return false
        stored.set(key, value)
        return true
      },
    }

    await expect(
      checkEmailDedup(" Person@Example.com ", 60_000, cache, "test-hmac-secret"),
    ).resolves.toMatchObject({ allowed: true })
    await expect(
      checkEmailDedup("person@example.com", 60_000, cache, "test-hmac-secret"),
    ).resolves.toMatchObject({ allowed: false })

    const key = [...stored.keys()][0]
    expect(key).toBeDefined()
    expect(key).not.toContain("person@example.com")
  })
})
