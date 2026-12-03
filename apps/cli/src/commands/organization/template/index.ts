import { Command } from "commander"

import { organizationTemplateAddCommand } from "@/commands/organization/template/add.js"
import { organizationTemplateInfoCommand } from "@/commands/organization/template/info.js"
import { organizationTemplateListCommand } from "@/commands/organization/template/list.js"
import { organizationTemplateRequestListingCommand } from "@/commands/organization/template/request-listing.js"

export const organizationTemplateCommand = new Command("template")
  .description("Manage templates owned by an organization")
  .addCommand(organizationTemplateListCommand)
  .addCommand(organizationTemplateInfoCommand)
  .addCommand(organizationTemplateRequestListingCommand)
  .addCommand(organizationTemplateAddCommand)
