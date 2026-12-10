import { Command } from "commander"

import { projectInfoCommand } from "@/commands/project/info.js"
import { projectListCommand } from "@/commands/project/list.js"
import { projectAddCommand } from "@/commands/project/add.js"

export const projectCommand = new Command("project")
  .description("Inspect projects imported into an organization")
  .configureHelp({ sortSubcommands: true })
  .addCommand(projectListCommand)
  .addCommand(projectInfoCommand)
  .addCommand(projectAddCommand)
