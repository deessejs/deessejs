import { serverEnv } from "@workspace/env/server"

/**
 * Better Auth basePath. It must match the Hono `/auth/*` mount under the
 * API base path. The auth configuration cannot import it from the API workspace
 * because the API package already depends on auth.
 */
export const AUTH_BASE_PATH = "/api/v1/auth"

/**
 * Build the canonical auth issuer from the API origin and the auth path.
 * The leading slash makes URL resolve the path at the origin root.
 */
export function createAuthIssuer(apiBaseUrl: string): string {
  return new URL(AUTH_BASE_PATH, apiBaseUrl).toString()
}

export const AUTH_ISSUER = createAuthIssuer(serverEnv.API_BASE_URL)

/** Use the issuer's scheme when Better Auth builds request-derived URLs. */
export function getAuthIssuerProtocol(issuer: string): "http" | "https" {
  const { protocol } = new URL(issuer)
  if (protocol === "http:") return "http"
  if (protocol === "https:") return "https"
  throw new Error(`Unsupported auth issuer protocol: ${protocol}`)
}
