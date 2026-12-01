import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type OutcomeOf,
  none,
  diagnostic,
  messageOf,
  cliError,
} from "../../output/lifecycle.js"
import pc from "picocolors"

import { bearerFetch } from "../../lib/auth/store/bearer-fetch.js"
import { clearAuth, readAuth } from "../../lib/auth/store/store.js"
import { internal } from "../../errors/index.js"
import { formatError } from "../../output/index.js"
async function run() {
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
}
const output = commandOutput<OutcomeOf<typeof run>>({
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

export const logoutCommand = command("logout", run, output).description(
  "Sign out this machine and remove the stored token"
)
