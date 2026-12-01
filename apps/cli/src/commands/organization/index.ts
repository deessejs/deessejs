import { Command } from "commander"

import { organizationCreateCommand } from "./create.js"
import { organizationCurrentCommand } from "./current.js"
import { organizationInfoCommand } from "./info.js"
import { organizationListCommand } from "./list.js"
import { organizationUseCommand } from "./use.js"
import { organizationTemplateCommand } from "./template/index.js"

export const organizationCommand = new Command("organization")
  .description("Manage your organizations")
  .configureHelp({ sortSubcommands: true })
  .addCommand(organizationListCommand)
  .addCommand(organizationUseCommand)
  .addCommand(organizationCurrentCommand)
  .addCommand(organizationInfoCommand)
  .addCommand(organizationCreateCommand)
  .addCommand(organizationTemplateCommand)
