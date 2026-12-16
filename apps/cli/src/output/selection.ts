import { makeCliError } from "@/errors/index.js"

export type OutputFormat = "json" | "text"
export const JSON_AND_TEXT = ["json", "text"] as const

export type OutputFlags = Readonly<{
  output?: string
  json?: boolean
  verbose?: boolean
}>

export type OutputSelection = Readonly<{
  format: OutputFormat
  verbose: boolean
}>

export function resolveOutputSelection(
  flags: OutputFlags,
  supported: readonly OutputFormat[] = JSON_AND_TEXT
): OutputSelection {
  if (flags.json && flags.output !== undefined && flags.output !== "json") {
    throw makeCliError(
      "invalid_arguments",
      `Conflicting output formats: --output ${flags.output} and --json.`
    )
  }
  const verbose = flags.verbose ?? false
  const requested = flags.output ?? (verbose && !flags.json ? "text" : "json")
  const format = supported.find((candidate) => candidate === requested)
  if (!format) {
    throw makeCliError(
      "invalid_arguments",
      `Unsupported output format "${requested}". Supported formats: ${supported.join(", ")}.`
    )
  }
  return Object.freeze({ format, verbose })
}
