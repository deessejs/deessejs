import { outputCommand, type OutputOptions } from "../lib/output-command.js"
import type { AddOptions } from "../utils/add-types.js"
import { runAddBlock } from "../utils/add-block.js"

export const addCommand = outputCommand("add")
  .description(
    "Add a published, GitHub, or local block to a selected project package"
  )
  .argument(
    "<source>",
    "published block slug, GitHub repository/directory URL, or local block directory"
  )
  .requiredOption("--target <id>", "package target id declared in deesse.json")
  .option("--ref <ref>", "Git ref for a GitHub source")
  .option(
    "--organization <slug>",
    "resolve an organization-owned block release"
  )
  .option("--dry-run", "print the plan without writing files")
  .option(
    "--install",
    "optionally install dependencies after applying the plan"
  )
  .option("--yes", "confirm and apply the plan without an interactive prompt")
  .action(async (input: string, { selection, ...options }: OutputOptions & AddOptions) => {
    await runAddBlock(input, options, selection)
  })
