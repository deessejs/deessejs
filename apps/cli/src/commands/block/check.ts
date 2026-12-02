import { formatError } from "../../output/index.js"
import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  failure,
  type Outcome,
  type Invocation,
  cliError,
  errorFields,
  diagnostic,
} from "../../output/lifecycle.js"
import { formatBlockCheck } from "../../output/table.js"
import { checkBlockSource } from "../../utils/resolve-block-info.js"

const output = commandOutput<
  Outcome<
    Awaited<ReturnType<typeof checkBlockSource>> & {
      ok: boolean
      command: "block check"
    },
    Awaited<ReturnType<typeof checkBlockSource>> & {
      ok: boolean
      command: "block check"
    }
  >
>({
  start: "Checking block source...",
  success: { json, text: (r) => text(formatBlockCheck(r)) },
  failure: { json, text: (r) => text(formatBlockCheck(r)) },
  rejection: {
    json: (e) => json({ ...errorFields(cliError(e)), command: "block check" }),
    text: (e) => diagnostic(formatError(cliError(e))),
  },
})

export const blockCheckCommand = command({
  name: "check",
  output,
  handler: async (
    _context: Invocation,
    source: string,
    options: { ref?: string }
  ) => {
    const data = await checkBlockSource(
      source,
      options.ref ? { ref: options.ref } : {}
    )
    const result = {
      ok: data.diagnostics.length === 0,
      command: "block check" as const,
      ...data,
    }
    return result.ok ? success(result) : failure(result)
  },
})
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
