import { Command } from "commander"

import { normalizeTemplateCommandArgs } from "../../template-command-args.js"
import { infoCommand } from "./info.js"
import { initCommand } from "./init.js"
import { listCommand } from "./list.js"
import { templatePublishCommand } from "./publish.js"
import { releasesCommand } from "./releases.js"
import { templateVersionCommand } from "./version.js"

const runNamespacedCommand = (command: Command): Promise<void> =>
  command.parseAsync(normalizeTemplateCommandArgs(process.argv)).then(() => {})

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
templateCommand.addCommand(
  new Command("list")
    .description("List available templates")
    .option("--category <name>", "filter to a single category")
    .option("--json", "JSON output for scripting")
    .option("--verbose", "show human-readable output")
    .action(() => runNamespacedCommand(listCommand))
)
templateCommand.addCommand(
  new Command("info")
    .description("Show details for one template")
    .argument(
      "<slug-or-github-url>",
      "template slug or HTTPS URL to a GitHub repository"
    )
    .option("--ref <branch>", "Git ref to inspect")
    .option("--json", "JSON output for scripting")
    .option("--verbose", "show human-readable output")
    .action(() => runNamespacedCommand(infoCommand))
)
templateCommand.addCommand(
  new Command("init")
    .description("Create a project from a template and install dependencies")
    .argument(
      "<slug-or-github-url>",
      "template slug or HTTPS URL to a GitHub repository"
    )
    .option(
      "--pm <name>",
      "override detected package manager (pnpm|npm|yarn|bun)"
    )
    .option("--dir <path>", "target directory")
    .option("--ref <branch>", "git ref to use")
    .option("--organization <slug>", "initialize an organization-owned managed template")
    .option("--no-install", "skip the install step")
    .option("--force", "allow an existing empty target directory")
    .option(
      "--verbose",
      "show initialization details and package manager output"
    )
    .option("--json", "JSON output for scripting")
    .action(() => runNamespacedCommand(initCommand))
)
