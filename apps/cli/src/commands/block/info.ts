import { formatError } from "../../output/index.js"
import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type OutcomeOf,
  cliError,
  errorFields,
  diagnostic,
} from "../../output/lifecycle.js"
import { resolveBlockDescriptorInfo } from "../../utils/resolve-block-info.js"
import { formatBlockInfo } from "../../output/table.js"
async function run(_: unknown, source: string, options: { ref?: string }) {
  const data = await resolveBlockDescriptorInfo(
    source,
    options.ref ? { ref: options.ref } : {}
  )
  return success({ ok: true, command: "block info", ...data })
}
const output = commandOutput<OutcomeOf<typeof run>>({
  start: "Reading block details...",
  success: { json, text: (r) => text(formatBlockInfo(r)) },
  rejection: {
    json: (e) => json({ ...errorFields(cliError(e)), command: "block info" }),
    text: (e) => diagnostic(formatError(cliError(e))),
  },
})

export const blockInfoCommand = command("info", run, output)
  .description("Show details for one block")
  .argument(
    "<directory-or-github-url>",
    "local block directory or HTTPS GitHub repository/directory URL"
  )
  .option(
    "--ref <git-ref>",
    "Git ref to inspect (defaults to the URL ref or repository default branch)"
  )
