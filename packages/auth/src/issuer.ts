/**
 * Better Auth basePath. It must match the Hono `/auth/*` mount under the
 * API base path. The auth package cannot import it from `@workspace/api`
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
