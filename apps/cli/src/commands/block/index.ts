import { Command } from "commander"

import { blockAddCommand } from "@/commands/block/add.js"
import { blockCheckCommand } from "@/commands/block/check.js"
import { blockInfoCommand } from "@/commands/block/info.js"
import { blockPublishCommand } from "@/commands/block/publish.js"

export const blockCommand = new Command("block").description(
  "Manage DeesseJS blocks"
)
blockCommand.configureHelp({ sortSubcommands: true })
blockCommand.addCommand(blockAddCommand)
blockCommand.addCommand(blockInfoCommand)
blockCommand.addCommand(blockCheckCommand)
blockCommand.addCommand(blockPublishCommand)
