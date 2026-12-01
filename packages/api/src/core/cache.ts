import {
  createCache,
  type CacheService,
  type RateLimitPolicy,
  type RateLimitResult,
} from "@workspace/cache"
import { serverEnv } from "@workspace/env/server"
import { logger } from "../constants/logger.js"

let cacheService: CacheService | null | undefined

function getCacheService(): CacheService | undefined {
  if (cacheService !== undefined) return cacheService ?? undefined

  const {
    UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN,
    BETTER_AUTH_SECRET,
  } = serverEnv
  if (!UPSTASH_REDIS_REST_URL || !UPSTASH_REDIS_REST_TOKEN || !BETTER_AUTH_SECRET) {
    if (serverEnv.NODE_ENV === "production") {
      throw new Error(
        "The API requires UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in production.",
      )
    }
    cacheService = null
    return undefined
  }

  cacheService = createCache({
    url: UPSTASH_REDIS_REST_URL,
    token: UPSTASH_REDIS_REST_TOKEN,
    hmacSecret: BETTER_AUTH_SECRET,
    environment: serverEnv.VERCEL_ENV ?? serverEnv.NODE_ENV,
  })
  return cacheService
}

export type RateLimitCheck = (
  policy: RateLimitPolicy,
  identifier: string,
) => Promise<RateLimitResult>

export function createApiRateLimiter(
  service: Pick<CacheService, "rateLimit"> | undefined,
): RateLimitCheck {
  return async (policy, identifier) => {
    if (!service) {
      return {
        allowed: true,
        limit: policy.limit,
        remaining: policy.limit,
        resetAt: Date.now() + policy.windowSeconds * 1_000,
      }
    }

    let result: RateLimitResult
    try {
      result = await service.rateLimit(policy, identifier)
    } catch {
      logger.warn("rate_limit_degraded", {
        scope: policy.scope,
        reason: "provider-error",
      })
      return {
        allowed: true,
        limit: policy.limit,
        remaining: policy.limit,
        resetAt: Date.now() + policy.windowSeconds * 1_000,
      }
    }
    if (result.degraded) {
      logger.warn("rate_limit_degraded", {
        scope: policy.scope,
        reason: result.degraded,
      })
    }
    return result
  }
}

const apiRateLimiter = createApiRateLimiter(getCacheService())
const apiCache = getCacheService()

export { apiCache, apiRateLimiter }
