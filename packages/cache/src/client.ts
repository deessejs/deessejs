import { createHash } from "node:crypto"
import { Redis } from "@upstash/redis"
import { createCacheOperations } from "./cache.js"
import { createRateLimiterFactory } from "./rate-limit.js"
import type { CacheEnvironment } from "./keys.js"

export interface CacheConfig {
  environment: CacheEnvironment
  hmacSecret: string
  token: string
  url: string
}

export interface CacheService {
  cache: ReturnType<typeof createCacheOperations>
  rateLimit: ReturnType<typeof createRateLimiterFactory>["limit"]
}

const services = new Map<string, CacheService>()

export function createCache(config: CacheConfig): CacheService {
  assertConfig(config)
  const identity = createHash("sha256")
    .update(`${config.url}\0${config.token}\0${config.environment}\0${config.hmacSecret}`)
    .digest("hex")
  const existing = services.get(identity)
  if (existing) return existing

  const redis = new Redis({
    url: config.url,
    token: config.token,
    signal: () => AbortSignal.timeout(1_000),
    enableTelemetry: false,
  })
  const service: CacheService = {
    cache: createCacheOperations(redis, config.environment),
    rateLimit: createRateLimiterFactory(
      redis,
      config.environment,
      config.hmacSecret,
    ).limit,
  }
  services.set(identity, service)
  return service
}

function assertConfig(config: CacheConfig): void {
  if (!config.url.startsWith("https://")) {
    throw new TypeError("Upstash Redis REST URL must use HTTPS")
  }
  if (!config.token || !config.hmacSecret) {
    throw new TypeError("Upstash token and cache HMAC secret are required")
  }
}
