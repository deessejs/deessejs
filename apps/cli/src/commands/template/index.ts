import { Command } from "commander"

import { infoCommand } from "@/commands/template/info.js"
import { initCommand } from "@/commands/template/init.js"
import { listCommand } from "@/commands/template/list.js"
import { templatePublishCommand } from "@/commands/template/publish.js"
import { releasesCommand } from "@/commands/template/releases.js"
import { templateVersionCommand } from "@/commands/template/version/index.js"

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
