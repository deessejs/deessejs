import { command } from "../../lib/command.js"
import { executeLogoutAction } from "./logout.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
  none,
  diagnostic,
  cliError,
} from "../../output/lifecycle.js"
import pc from "picocolors"

import { formatError } from "../../output/index.js"
const output = commandOutput<OutcomeOf<typeof executeLogoutAction>>({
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

export const logoutCommand = command("logout", executeLogoutAction, output).description(
  "Sign out this machine and remove the stored token"
)
