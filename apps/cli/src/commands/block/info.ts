import { Command } from "commander"
import ora from "ora"

import { CliError, internal } from "../../errors/index.js"
import { printBlockInfo, printError, printJson } from "../../output/index.js"
import { resolveBlockDescriptorInfo } from "../../utils/resolve-block-info.js"

export const blockInfoCommand = new Command("info")
  .description("Show details for one block")
  .argument(
    "<directory-or-github-url>",
    "local block directory or HTTPS GitHub repository/directory URL"
  )
  .option(
    "--ref <git-ref>",
    "Git ref to inspect (defaults to the URL ref or repository default branch)"
  )
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(
    async (
      source: string,
      options: { ref?: string; json?: boolean; verbose?: boolean }
    ) => {
      const json = !options.verbose || !!options.json
      const spinner = json
        ? null
        : ora("Reading block details...").start()

      try {
        const info = await resolveBlockDescriptorInfo(source, {
          ...(options.ref ? { ref: options.ref } : {}),
        })
        spinner?.succeed("Block details loaded")

        if (json) {
          printJson({
            ok: true,
            command: "block info",
            ...info,
          })
        } else {
          printBlockInfo(info)
        }
      } catch (error) {
        spinner?.fail("Failed to read block details")
        if (error instanceof CliError) {
          if (json) {
            printJson({
              ok: false,
              code: error.code,
              message: error.message,
              hint: error.hint,
            })
          } else {
            printError(error)
          }
          process.exit(error.exitCode())
        }
        throw internal(error instanceof Error ? error.message : String(error))
      }
    }
  )
