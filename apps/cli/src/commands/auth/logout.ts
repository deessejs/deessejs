import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  success,
  text,
  type Outcome,
  none,
  diagnostic,
  cliError,
  messageOf,
} from "../../output/lifecycle.js"
import pc from "picocolors"

import { formatError } from "../../output/index.js"
import { bearerFetch } from "../../lib/auth/store/bearer-fetch.js"
import { clearAuth, readAuth } from "../../lib/auth/store/store.js"
import { internal } from "../../errors/index.js"

const output = commandOutput<
  Outcome<
    | {
        ok: true
        reason: "no_session"
        localTokenCleared: false
        serverSignOutSucceeded: null
        serverStatus: null
      }
    | {
        ok: true
        localTokenCleared: true
        serverSignOutSucceeded: boolean
        serverStatus: number
      }
  >
>({
  start: "Signing out...",
  success: {
    json,
    text: (r) =>
      r.serverStatus === null
        ? none()
        : text(
            (r.serverSignOutSucceeded
              ? ""
              : pc.yellow(
                  `Server returned HTTP ${r.serverStatus} on sign-out; server sign-out was not confirmed.`
                ) + "\n") +
              pc.green(
                r.serverSignOutSucceeded
                  ? "✓ signed out"
                  : "✓ local token cleared"
              )
          ),
  },
  rejection: {
    json: (e) => diagnostic(formatError(cliError(e))),
    text: (e) => diagnostic(formatError(cliError(e))),
  },
})

export const logoutCommand = command({
  name: "logout",
  output,
  handler: async () => {
    const stored = readAuth()
    if (!stored)
      return success({
        ok: true,
        reason: "no_session",
        localTokenCleared: false,
        serverSignOutSucceeded: null,
        serverStatus: null,
      })
    try {
      const res = await bearerFetch("sign-out", stored.access_token, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      })
      clearAuth()
      return success({
        ok: true,
        localTokenCleared: true,
        serverSignOutSucceeded: res.ok,
        serverStatus: res.status,
      })
    } catch (error) {
      clearAuth()
      throw internal(
        "Server sign-out was not confirmed. The local token was cleared. " +
          messageOf(error)
      )
    }
  },
}).description("Sign out this machine and remove the stored token")
