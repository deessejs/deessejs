import { Command } from "commander"
import { templateVersionMajorCommand } from "./major.js"
import { templateVersionMinorCommand } from "./minor.js"
import { templateVersionPatchCommand } from "./patch.js"

export const templateVersionCommand = new Command("version")
  .description("Bump the local template descriptor version")
  .addCommand(templateVersionPatchCommand)
  .addCommand(templateVersionMinorCommand)
  .addCommand(templateVersionMajorCommand)

templateVersionCommand.configureHelp({ sortSubcommands: true })
