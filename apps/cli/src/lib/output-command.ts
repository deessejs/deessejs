import { Command } from "commander"
import {
  JSON_AND_TEXT,
  resolveOutputSelection,
  type OutputFormat,
  type OutputSelection,
} from "../output/selection.js"

export type OutputOptions = { selection: OutputSelection }

/** Tie help and validation to the same formats before the action starts. */
export function outputCommand(
  name: string,
  supported: readonly OutputFormat[] = JSON_AND_TEXT
) {
  return new Command(name)
    .option("--output <format>", `result format (${supported.join(", ")})`)
    .option("--json", "select JSON output")
    .option(
      "--verbose",
      "enable available diagnostics and default to text output"
    )
    .hook("preAction", (command) => {
      command.setOptionValue(
        "selection",
        resolveOutputSelection(command.opts(), supported)
      )
    })
}
