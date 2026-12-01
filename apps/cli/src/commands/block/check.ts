import { Command } from "commander"
import ora from "ora"

import { CliError, internal } from "../../errors/index.js"
import { printBlockCheck, printError, printJson } from "../../output/index.js"
import { checkBlockSource } from "../../utils/resolve-block-info.js"

export const blockCheckCommand = new Command("check")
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
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action((source: string, options: BlockCommandOptions) =>
    runBlockCheck(source, options)
  )

type BlockCommandOptions = { ref?: string; json?: boolean; verbose?: boolean }
type BlockSpinner = ReturnType<typeof ora> | null

async function runBlockCheck(
  source: string,
  options: BlockCommandOptions
): Promise<void> {
  const json = !options.verbose || !!options.json
  const spinner = json ? null : ora("Checking block source...").start()
  try {
    const result = await checkBlockSource(source, {
      ...(options.ref ? { ref: options.ref } : {}),
    })
    reportBlockCheck(result, json, spinner)
  } catch (error) {
    handleBlockCheckError(error, json, spinner)
  }
}

function reportBlockCheck(
  result: Awaited<ReturnType<typeof checkBlockSource>>,
  json: boolean,
  spinner: BlockSpinner
): void {
  const valid = result.diagnostics.length === 0
  if (json) {
    printJson({ ok: valid, command: "block check", ...result })
  } else {
    if (valid) spinner?.succeed("Block source is valid")
    else spinner?.fail("Block source validation failed")
    printBlockCheck(result)
  }
  if (!valid) process.exitCode = 1
}

function handleBlockCheckError(
  error: unknown,
  json: boolean,
  spinner: BlockSpinner
): never {
  spinner?.fail("Failed to check block source")
  if (!(error instanceof CliError)) {
    throw internal(error instanceof Error ? error.message : String(error))
  }
  if (json) {
    printJson({
      ok: false,
      command: "block check",
      code: error.code,
      message: error.message,
      hint: error.hint,
    })
  } else {
    printError(error)
  }
  process.exit(error.exitCode())
}
