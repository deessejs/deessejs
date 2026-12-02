import { formatError } from "../../output/index.js"
import { command } from "../../lib/command.js"
import type { ExecuteBlockInfo } from "./block.types.js"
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
import { formatBlockInfo } from "../../output/table.js"
import { resolveBlockDescriptorInfo } from "../../utils/resolve-block-info.js"

const output = commandOutput<OutcomeOf<ExecuteBlockInfo>>({
  start: "Reading block details...",
  success: { json, text: (r) => text(formatBlockInfo(r)) },
  rejection: {
    json: (e) => json({ ...errorFields(cliError(e)), command: "block info" }),
    text: (e) => diagnostic(formatError(cliError(e))),
  },
})

export const blockInfoCommand = command({
  name: "info",
  output,
  handler: async (_: unknown, source: string, options: { ref?: string }) => {
    const data = await resolveBlockDescriptorInfo(
      source,
      options.ref ? { ref: options.ref } : {}
    )
    return success({ ok: true, command: "block info", ...data })
  },
})
  .description("Show details for one block")
  .argument(
    "<directory-or-github-url>",
    "local block directory or HTTPS GitHub repository/directory URL"
  )
  .option(
    "--ref <git-ref>",
    "Git ref to inspect (defaults to the URL ref or repository default branch)"
  )
