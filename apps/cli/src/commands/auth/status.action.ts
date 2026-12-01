import { success, messageOf } from "../../output/lifecycle.js"
import { bearerFetch } from "../../lib/auth/store/bearer-fetch.js"
import { readAuth, type StoredAuth } from "../../lib/auth/store/store.js"
import { internal } from "../../errors/index.js"

/**
 * Read-only validation of the stored bearer token against the server session.
 * A missing or invalid session is a normal result and never echoes the token.
 */
type StoredUser = StoredAuth["user"]

export const formatStored = (
  stored: Pick<StoredAuth, "user" | "fetchedAt">
): string => {
  const userBits: string[] = []
  if (stored.user.email) userBits.push(stored.user.email)
  if (stored.user.name) userBits.push(stored.user.name)
  if (stored.user.id) userBits.push(`(${stored.user.id})`)
  const who = userBits.length > 0 ? userBits.join(" ") : "unknown user"
  const when = new Date(stored.fetchedAt).toLocaleString()
  return `${who}, token fetched ${when}`
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const validateSession = async (
  accessToken: string
): Promise<StoredUser | null> => {
  const res = await bearerFetch("get-session", accessToken, { method: "GET" })
  if (res.status !== 200) return null
  const body: unknown = await res.json()
  if (!isRecord(body) || !isRecord(body.user)) return null
  const user = body.user
  if (typeof user.id !== "string") return null
  if ("email" in user && typeof user.email !== "string") return null
  if ("name" in user && typeof user.name !== "string") return null
  return {
    id: user.id,
    ...(typeof user.email === "string" ? { email: user.email } : {}),
    ...(typeof user.name === "string" ? { name: user.name } : {}),
  }
}

export async function executeAuthStatus() {
  const stored = readAuth()
  if (!stored) return success({ ok: false, reason: "no_session" })
  try {
    const user = await validateSession(stored.access_token)
    if (!user)
      return success({
        ok: false,
        reason: "session_invalid",
        stored: { user: stored.user, fetchedAt: stored.fetchedAt },
      })
    return success({ ok: true, user, fetchedAt: stored.fetchedAt })
  } catch (error) {
    throw internal(messageOf(error))
  }
}
