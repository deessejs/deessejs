import { CoreInternalError } from "../errors/index.js"
import {
  createCache,
  type CacheService,
  type RateLimitPolicy,
  type RateLimitResult,
} from "@workspace/cache"
import { serverEnv } from "@workspace/env/server"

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
      throw new CoreInternalError(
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
  service:
    | Pick<CacheService, "rateLimit">
    | undefined
    | (() => Pick<CacheService, "rateLimit"> | undefined),
  onDegraded: (scope: string, reason: string) => void = () => {},
): RateLimitCheck {
  return async (policy, identifier) => {
    const resolvedService =
      typeof service === "function" ? service() : service
    if (!resolvedService) {
      return {
        allowed: true,
        limit: policy.limit,
        remaining: policy.limit,
        resetAt: Date.now() + policy.windowSeconds * 1_000,
      }
    }

    let result: RateLimitResult
    try {
      result = await resolvedService.rateLimit(policy, identifier)
    } catch {
      onDegraded(policy.scope, "provider-error")
      return {
        allowed: true,
        limit: policy.limit,
        remaining: policy.limit,
        resetAt: Date.now() + policy.windowSeconds * 1_000,
      }
    }
    if (result.degraded) {
      onDegraded(policy.scope, result.degraded)
    }
    return result
  }
}

/** Resolve provider credentials on first operation, not module import. */
export function createApiCache(onDegraded: (scope: string, reason: string) => void) {
  const apiRateLimiter = createApiRateLimiter(getCacheService, onDegraded)
  return {
    apiRateLimiter,
    getApiCacheOperations: () => getCacheService()?.cache,
  }
}
