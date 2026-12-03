import { Command } from "commander"
import { templateVersionMajorCommand } from "@/commands/template/version/major.js"
import { templateVersionMinorCommand } from "@/commands/template/version/minor.js"
import { templateVersionPatchCommand } from "@/commands/template/version/patch.js"

export const templateVersionCommand = new Command("version")
  .description("Bump the local template descriptor version")
  .addCommand(templateVersionPatchCommand)
  .addCommand(templateVersionMinorCommand)
  .addCommand(templateVersionMajorCommand)

templateVersionCommand.configureHelp({ sortSubcommands: true })
