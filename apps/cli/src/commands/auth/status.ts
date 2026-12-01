import { formatError } from "../../output/index.js"
import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type OutcomeOf,
  diagnostic,
  messageOf,
  cliError,
} from "../../output/lifecycle.js"
import pc from "picocolors"

import { bearerFetch } from "../../lib/auth/store/bearer-fetch.js"
import { readAuth, type StoredAuth } from "../../lib/auth/store/store.js"
import { internal } from "../../errors/index.js"

/**
 * deesse auth status.
 *
 * Read-only command. Validates the stored session token
 * against the server's /get-session endpoint. The typed
 * better-auth client cannot drive this case (it sends the
 * session cookie, not a caller-supplied bearer token),
 * so this command uses the bearer-fetch helper directly.
 *
 * Terminal states:
 *  - No auth.json: yellow notice, exit 0. No session is the
 *    normal pre-login state.
 *  - Token still valid server-side: green ✓, identity
 *    echoed back, fetchedAt shown.
 *  - Token revoked or expired server-side: yellow notice,
 *    stale identity shown for context, exit 0. The user
 *    reruns auth login.
 *
 * The token itself is never echoed.
 */

type StoredUser = StoredAuth["user"]

const formatStored = (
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
  if (!isRecord(body) || !isRecord(body.user)) {
    return null
  }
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

async function run() {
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
const output = commandOutput<OutcomeOf<typeof run>>({
  start: "Checking session...",
  success: {
    json,
    text: (r) => {
      if (r.ok)
        return text(
          pc.green("✓ active session") + "\n" + pc.dim(formatStored(r))
        )
      if (r.reason === "no_session")
        return diagnostic(
          pc.yellow(
            "no active session. Run `deesse auth login` to authorise this machine."
          )
        )
      return text(
        pc.yellow(
          "The stored token no longer matches an active session on the server. Run `deesse auth login` again."
        ) +
          "\n" +
          pc.dim(formatStored(r.stored))
      )
    },
  },
  rejection: {
    json: (e) => diagnostic(formatError(cliError(e))),
    text: (e) => diagnostic(formatError(cliError(e))),
  },
})

export const statusCommand = command("status", run, output).description(
  "Show the current CLI auth session"
)
