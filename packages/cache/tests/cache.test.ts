import type { Redis } from "@upstash/redis"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createCacheOperations } from "../src/cache.js"

describe("cache operations", () => {
  const redis = {
    del: vi.fn(),
    get: vi.fn(),
    set: vi.fn(),
  }
  const cache = createCacheOperations(redis as unknown as Redis, "test")

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("uses a namespaced key and explicit expiry for values", async () => {
    redis.get.mockResolvedValue({ value: 1 })
    await expect(cache.get("catalog", "featured")).resolves.toEqual({ value: 1 })
    await cache.set("catalog", "featured", { value: 2 }, 60)

    expect(redis.get).toHaveBeenCalledWith("deessejs:test:cache:catalog:featured")
    expect(redis.set).toHaveBeenCalledWith(
      "deessejs:test:cache:catalog:featured",
      { value: 2 },
      { ex: 60 },
    )
  })

  it("uses atomic NX with TTL for one-time markers", async () => {
    redis.set.mockResolvedValueOnce("OK").mockResolvedValueOnce(null)

    await expect(cache.setIfAbsent("dedup", "marker", "1", 30)).resolves.toBe(true)
    await expect(cache.setIfAbsent("dedup", "marker", "1", 30)).resolves.toBe(false)

    expect(redis.set).toHaveBeenCalledWith(
      "deessejs:test:cache:dedup:marker",
      "1",
      { ex: 30, nx: true },
    )
  })

  it("deletes namespaced values and rejects invalid TTLs", async () => {
    await cache.delete("catalog", "featured")
    expect(redis.del).toHaveBeenCalledWith("deessejs:test:cache:catalog:featured")
    await expect(cache.set("catalog", "a", 1, 0)).rejects.toThrow(RangeError)
    await expect(cache.setIfAbsent("dedup", "a", "1", 1.5)).rejects.toThrow(RangeError)
  })
})
