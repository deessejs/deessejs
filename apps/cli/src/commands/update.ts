import { outputCommand, type OutputOptions } from "../lib/output-command.js"
import { executeUpdateCommand } from "./update/command.js"

/**
 * Commander entry point for the explicit self-update operation. The command
 * delegates all lookup, policy, side effects, and output orchestration to the
 * update command module so this registration file remains a thin CLI adapter.
 */
export const updateCommand = outputCommand("update")
  .alias("upgrade")
  .description("Check for updates and update a recognized global install")
  .action(async (options: OutputOptions) => {
    const exitCode = await executeUpdateCommand(options.selection.format)
    if (exitCode !== 0) process.exitCode = exitCode
  })
