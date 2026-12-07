import { isIP } from "node:net"
import { hashIdentifier } from "@workspace/cache"
import { apiRateLimiter, getApiCacheOperations } from "../../adapters/cache.js"
import type { RateLimitCheck } from "../../adapters/cache.js"
import type { CacheOperations } from "@workspace/cache"
import { logger } from "../../constants/logger.js"
import { serverEnv } from "@workspace/env/server"

/**
 * Per-IP and per-email rate-limit primitives for oRPC procedures.
 *
 * Uses the shared API rate-limit service while retaining the oRPC
 * handler shape (`Headers` in, `{ allowed }` verdict out, never throws).
 *
 * V1 trade-offs (intentional, documented):
 *
 *   - Fixed window: a client can burst at the boundary (e.g. 2 * limit
 *     in 2 seconds if they straddle a window). Sliding windows are
 *     more accurate but costlier and not necessary at this volume.
 *   - Source IP from `X-Forwarded-For`. Vercel overwrites the
 *     header at the edge, so it is trustworthy in production. If
 *     the deployment ever moves behind another ingress, sanitize
 *     the rightmost trusted hop instead of trusting the leftmost
 *     field.
 *
 * Never throws: returns a `{ allowed, ... }` discriminant.
 */

/**
 * Extract the first client IP from `X-Forwarded-For` (set by Vercel
 * at the edge). Falls back to `X-Real-IP`, then to the literal
 * "unknown" so a missing header never throws, it just buckets
 * every request together (worse than tracking per-IP, but better
 * than crashing).
 */
export const clientIp = (headers: Headers): string => {
  const xff = headers.get("x-forwarded-for")
  if (xff) {
    const first = xff.split(",")[0]?.trim()
    if (first) return first
  }
  const real = headers.get("x-real-ip")
  if (real) return real
  return "unknown"
}

export interface LimitVerdict {
  allowed: boolean
  remaining: number
  resetSeconds: number
}

export interface DedupVerdict {
  allowed: boolean
  /** Milliseconds since the last submission with this email; -1 if none seen. */
  sinceLastMs: number
}

/**
 * Read Vercel's edge-generated client IP when running on Vercel.
 * Vercel overwrites this signal at the edge; arbitrary forwarded headers
 * are deliberately ignored. Outside Vercel, callers keep their other limits.
 */
export const trustedVercelClientIp = (
  headers: Headers,
  vercelEnv: string | undefined = serverEnv.VERCEL_ENV,
): string | undefined => {
  if (!vercelEnv) return undefined
  const forwarded = headers.get("x-vercel-forwarded-for")
  if (!forwarded) return undefined
  const first = forwarded.split(",")[0]?.trim()
  return first && isIP(first) ? first : undefined
}

/** Shared email and per-client limits for public project inquiry submissions. */
export const checkProjectInquirySubmissionLimit = async (
  email: string,
  headers: Headers,
  check: RateLimitCheck = apiRateLimiter,
  vercelEnv: string | undefined = serverEnv.VERCEL_ENV,
): Promise<LimitVerdict> => {
  const ip = trustedVercelClientIp(headers, vercelEnv)
  if (ip) {
    const ipVerdict = await checkIdentifierLimit(
      ip,
      20,
      60 * 60_000,
      "orpc:project-inquiries:ip",
      check,
    )
    if (!ipVerdict.allowed) return ipVerdict
  }

  return checkIdentifierLimit(
    email,
    5,
    60 * 60_000,
    "orpc:project-inquiries:email",
    check,
  )
}

/**
 * Per-IP fixed-window rate limit for the named API route scope.
 */
export const checkIpLimit = async (
  ip: string,
  limit = 5,
  windowMs = 60_000,
  scope = "orpc:ip",
  check: RateLimitCheck = apiRateLimiter,
): Promise<LimitVerdict> => checkIdentifierLimit(ip, limit, windowMs, scope, check)

/**
 * Fixed-window rate limit for a stable, server-derived identifier.
 */
export const checkIdentifierLimit = async (
  identifier: string,
  limit: number,
  windowMs: number,
  scope: string,
  check: RateLimitCheck = apiRateLimiter,
): Promise<LimitVerdict> => {
  const result = await check(
    { scope, limit, windowSeconds: Math.ceil(windowMs / 1_000) },
    identifier,
  )
  return {
    allowed: result.allowed,
    remaining: result.remaining,
    resetSeconds: Math.max(0, Math.ceil((result.resetAt - Date.now()) / 1_000)),
  }
}

/**
 * Per-email single-shot dedup. The contact can re-submit after the
 * window passes (default: 60s). Tighter than the IP limit, designed
 * to absorb accidental double-clicks and impatient retries without
 * blocking legitimate use.
 */
export const checkEmailDedup = async (
  email: string,
  windowMs = 60_000,
  cache: Pick<CacheOperations, "get" | "setIfAbsent"> | undefined =
    getApiCacheOperations(),
  hmacSecret: string | undefined = serverEnv.BETTER_AUTH_SECRET,
): Promise<DedupVerdict> => {
  const now = Date.now()
  if (!cache || !hmacSecret) {
    return { allowed: true, sinceLastMs: -1 }
  }

  const purpose = "playbook-email-dedup"
  const key = hashIdentifier(
    hmacSecret,
    purpose,
    email.trim().toLowerCase(),
  )
  const ttlSeconds = Math.ceil(windowMs / 1_000)

  try {
    const inserted = await cache.setIfAbsent(
      purpose,
      key,
      String(now),
      ttlSeconds,
    )
    if (inserted) return { allowed: true, sinceLastMs: -1 }

    const firstSeen = await cache.get<string>(purpose, key)
    const firstSeenAt = firstSeen ? Number(firstSeen) : now
    return { allowed: false, sinceLastMs: Math.max(0, now - firstSeenAt) }
  } catch {
    logger.warn("rate_limit_degraded", {
      scope: purpose,
      reason: "provider-error",
    })
    return { allowed: true, sinceLastMs: -1 }
  }
}
