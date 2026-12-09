import { timingSafeEqual } from "node:crypto"
import type { Context } from "hono"

export function cleanupAuthorizationFailure(
  context: Context,
  authorization: string | undefined,
  secret: string | undefined,
): Response | undefined {
  if (!secret) return context.json({ error: "Cleanup is not configured." }, 503)

  const providedAuthorization = authorization ?? ""
  const provided = Buffer.from(providedAuthorization.replace(/^Bearer\s+/i, ""))
  const expected = Buffer.from(secret)
  if (
    !/^Bearer\s+/i.test(providedAuthorization) ||
    provided.byteLength !== expected.byteLength ||
    !timingSafeEqual(provided, expected)
  ) {
    return context.json({ error: "Unauthorized." }, 401)
  }

  return undefined
}
