import { Command } from "commander"

import { infoCommand } from "./info.js"
import { initCommand } from "./init.js"
import { listCommand } from "./list.js"
import { templatePublishCommand } from "./publish.js"
import { releasesCommand } from "./releases.js"
import { templateVersionCommand } from "./version/index.js"

export const templateCommand = new Command("template")
  .alias("templates")
  .description("Browse and create projects from templates")
templateCommand.configureHelp({
  sortSubcommands: true,
  subcommandTerm: (command) => command.name(),
})
templateCommand.addHelpText("after", "\nAlias: templates")
templateCommand.addCommand(templateVersionCommand)
templateCommand.addCommand(templatePublishCommand)
templateCommand.addCommand(releasesCommand)
templateCommand.addCommand(listCommand)
templateCommand.addCommand(infoCommand)
templateCommand.addCommand(initCommand)
