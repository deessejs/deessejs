import { Command } from "commander"

import { blockCheckCommand } from "./check.js"
import { blockInfoCommand } from "./info.js"
import { blockPublishCommand } from "./publish.js"

export const blockCommand = new Command("block").description(
  "Inspect DeesseJS blocks"
)
blockCommand.configureHelp({ sortSubcommands: true })
blockCommand.addCommand(blockInfoCommand)
blockCommand.addCommand(blockCheckCommand)
blockCommand.addCommand(blockPublishCommand)
