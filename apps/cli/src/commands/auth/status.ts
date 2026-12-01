import { formatError } from "../../output/index.js"
import { command } from "../../lib/command.js"
import { executeAuthStatus, formatStored } from "./status.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
  diagnostic,
  cliError,
} from "../../output/lifecycle.js"
import pc from "picocolors"


const output = commandOutput<OutcomeOf<typeof executeAuthStatus>>({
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

export const statusCommand = command("status", executeAuthStatus, output).description(
  "Show the current CLI auth session"
)
