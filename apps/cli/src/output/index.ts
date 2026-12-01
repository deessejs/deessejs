import pc from "picocolors"

import type { CliError } from "../errors/index.js"

export const printJson = (value: unknown): void => {
  process.stdout.write(JSON.stringify(value, null, 2) + "\n")
}

export const formatError = (err: CliError): string =>
  `${pc.red("Error")}: ${err.message}\n` +
  (err.hint ? `${pc.dim("Hint")}: ${err.hint}\n` : "") +
  `${pc.dim("Code")}: ${err.code}\n`

export const printError = (err: CliError): void => {
  process.stderr.write(formatError(err))
}
