import { createApiCache } from "@workspace/core/cache"
import { logger } from "./constants/logger.js"

export type { RateLimitCheck } from "@workspace/core/cache"

export const { apiRateLimiter, getApiCacheOperations } = createApiCache(
  (scope, reason) => logger.warn("rate_limit_degraded", { scope, reason }),
)
