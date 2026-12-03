import { Command } from "commander"

import { organizationCreateCommand } from "@/commands/organization/create.js"
import { organizationCurrentCommand } from "@/commands/organization/current.js"
import { organizationInfoCommand } from "@/commands/organization/info.js"
import { organizationListCommand } from "@/commands/organization/list.js"
import { organizationUseCommand } from "@/commands/organization/use.js"
import { organizationTemplateCommand } from "@/commands/organization/template/index.js"

export const organizationCommand = new Command("organization")
  .description("Manage your organizations")
  .configureHelp({ sortSubcommands: true })
  .addCommand(organizationListCommand)
  .addCommand(organizationUseCommand)
  .addCommand(organizationCurrentCommand)
  .addCommand(organizationInfoCommand)
  .addCommand(organizationCreateCommand)
  .addCommand(organizationTemplateCommand)
