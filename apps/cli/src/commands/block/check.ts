import { formatError } from "../../output/index.js"
import { command } from "../../lib/command.js"
import { executeBlockCheck } from "./check.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
  cliError,
  errorFields,
  diagnostic,
} from "../../output/lifecycle.js"
import { formatBlockCheck } from "../../output/table.js"
const output = commandOutput<OutcomeOf<typeof executeBlockCheck>>({
  start: "Checking block source...",
  success: { json, text: (r) => text(formatBlockCheck(r)) },
  failure: { json, text: (r) => text(formatBlockCheck(r)) },
  rejection: {
    json: (e) => json({ ...errorFields(cliError(e)), command: "block check" }),
    text: (e) => diagnostic(formatError(cliError(e))),
  },
})

export const blockCheckCommand = command("check", executeBlockCheck, output)
  .description("Validate a block descriptor and all referenced source files")
  .argument(
    "[directory-or-github-url]",
    "local block directory or supported HTTPS GitHub source",
    "."
  )
  .option(
    "--ref <git-ref>",
    "Git ref to check (defaults to the URL ref or repository default branch)"
  )
