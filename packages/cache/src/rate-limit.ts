import { Ratelimit } from "@upstash/ratelimit"
import type { Redis } from "@upstash/redis"
import { createKeyspace, hashIdentifier } from "./keys.js"
import type { CacheEnvironment } from "./keys.js"

export interface RateLimitPolicy {
  limit: number
  scope: string
  windowSeconds: number
}
export interface RateLimitResult {
  allowed: boolean
  degraded?: "timeout" | "provider-error"
  limit: number
  remaining: number
  resetAt: number
}

export function createRateLimiterFactory(
  redis: Redis,
  environment: CacheEnvironment,
  hmacSecret: string,
) {
  const { rateLimitPrefix } = createKeyspace(environment)
  const limiters = new Map<string, Ratelimit>()

  return {
    async limit(
      policy: RateLimitPolicy,
      identifier: string,
    ): Promise<RateLimitResult> {
      assertPolicy(policy)
      const policyKey = `${policy.scope}:${policy.limit}:${policy.windowSeconds}`
      let limiter = limiters.get(policyKey)
      if (!limiter) {
        limiter = new Ratelimit({
          redis,
          limiter: Ratelimit.fixedWindow(policy.limit, `${policy.windowSeconds} s`),
          prefix: rateLimitPrefix(policy.scope),
          analytics: false,
          timeout: 1_000,
        })
        limiters.set(policyKey, limiter)
      }

      try {
        const checkedAt = Date.now()
        const result = await limiter.limit(
          hashIdentifier(hmacSecret, policy.scope, identifier),
        )
        if (result.reason === "timeout") {
          return {
            allowed: true,
            degraded: "timeout",
            limit: policy.limit,
            remaining: policy.limit,
            resetAt: checkedAt + policy.windowSeconds * 1_000,
          }
        }
        return {
          allowed: result.success,
          limit: result.limit,
          remaining: result.remaining,
          resetAt: result.reset,
        }
      } catch {
        return {
          allowed: true,
          degraded: "provider-error",
          limit: policy.limit,
          remaining: policy.limit,
          resetAt: Date.now() + policy.windowSeconds * 1_000,
        }
      }
    },
  }
}

function assertPolicy(policy: RateLimitPolicy): void {
  if (!Number.isInteger(policy.limit) || policy.limit < 1) {
    throw new RangeError("Rate limit must be a positive integer")
  }
  if (!Number.isInteger(policy.windowSeconds) || policy.windowSeconds < 1) {
    throw new RangeError("Rate-limit window must be a positive integer number of seconds")
  }
  if (!policy.scope || !/^[a-zA-Z0-9:._-]+$/.test(policy.scope)) {
    throw new TypeError("Rate-limit scope must be a non-empty safe identifier")
  }
}
