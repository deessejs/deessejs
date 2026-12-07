import { Command } from "commander"
import { cacheClearCommand } from "@/commands/cache/clear.js"

export const cacheCommand = new Command("cache").description(
  "Manage local CLI response cache"
)
cacheCommand.configureHelp({ sortSubcommands: true })
cacheCommand.addCommand(cacheClearCommand)
