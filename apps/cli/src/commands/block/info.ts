import { formatError } from "../../output/index.js"
import { command } from "../../lib/command.js"
import { executeBlockInfo } from "./info.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
  cliError,
  errorFields,
  diagnostic,
} from "../../output/lifecycle.js"
import { formatBlockInfo } from "../../output/table.js"
const output = commandOutput<OutcomeOf<typeof executeBlockInfo>>({
  start: "Reading block details...",
  success: { json, text: (r) => text(formatBlockInfo(r)) },
  rejection: {
    json: (e) => json({ ...errorFields(cliError(e)), command: "block info" }),
    text: (e) => diagnostic(formatError(cliError(e))),
  },
})

export const blockInfoCommand = command("info", executeBlockInfo, output)
  .description("Show details for one block")
  .argument(
    "<directory-or-github-url>",
    "local block directory or HTTPS GitHub repository/directory URL"
  )
  .option(
    "--ref <git-ref>",
    "Git ref to inspect (defaults to the URL ref or repository default branch)"
  )
