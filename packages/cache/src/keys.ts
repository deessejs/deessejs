import { createHmac } from "node:crypto"

export type CacheEnvironment = "development" | "test" | "preview" | "production"

export function createKeyspace(environment: CacheEnvironment) {
  const root = `deessejs:${environment}`

  return {
    cacheKey(purpose: string, key: string): string {
      assertNamespace(purpose)
      assertNamespace(key)
      return `${root}:cache:${purpose}:${key}`
    },
    rateLimitPrefix(scope: string): string {
      assertNamespace(scope)
      return `${root}:ratelimit:${scope}`
    },
  }
}

export function hashIdentifier(secret: string, scope: string, identifier: string) {
  if (!secret) throw new TypeError("Cache HMAC secret must not be empty")
  return createHmac("sha256", secret)
    .update(`deessejs-cache\0${scope}\0${identifier}`)
    .digest("hex")
}

function assertNamespace(value: string): void {
  if (!value || !/^[a-zA-Z0-9:._-]+$/.test(value)) {
    throw new TypeError("Cache namespace values must be non-empty safe identifiers")
  }
}
