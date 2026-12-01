import type { Redis } from "@upstash/redis"
import { createKeyspace } from "./keys.js"
import type { CacheEnvironment } from "./keys.js"

export interface CacheOperations {
  delete(purpose: string, key: string): Promise<void>
  get<T>(purpose: string, key: string): Promise<T | null>
  set<T>(purpose: string, key: string, value: T, ttlSeconds: number): Promise<void>
  setIfAbsent(
    purpose: string,
    key: string,
    value: string,
    ttlSeconds: number,
  ): Promise<boolean>
}

export function createCacheOperations(
  redis: Redis,
  environment: CacheEnvironment,
): CacheOperations {
  const { cacheKey } = createKeyspace(environment)

  return {
    async delete(purpose: string, key: string) {
      await redis.del(cacheKey(purpose, key))
    },
    async get<T>(purpose: string, key: string): Promise<T | null> {
      return redis.get<T>(cacheKey(purpose, key))
    },
    async set<T>(
      purpose: string,
      key: string,
      value: T,
      ttlSeconds: number,
    ): Promise<void> {
      assertTtl(ttlSeconds)
      await redis.set(cacheKey(purpose, key), value, { ex: ttlSeconds })
    },
    async setIfAbsent(
      purpose: string,
      key: string,
      value: string,
      ttlSeconds: number,
    ): Promise<boolean> {
      assertTtl(ttlSeconds)
      const result = await redis.set(cacheKey(purpose, key), value, {
        ex: ttlSeconds,
        nx: true,
      })
      return result === "OK"
    },
  }
}

function assertTtl(ttlSeconds: number): void {
  if (!Number.isInteger(ttlSeconds) || ttlSeconds < 1) {
    throw new RangeError("Cache TTL must be a positive integer number of seconds")
  }
}
