import { Command } from "commander"

import { organizationTemplateAddCommand } from "./add.js"
import { organizationTemplateInfoCommand } from "./info.js"
import { organizationTemplateListCommand } from "./list.js"
import { organizationTemplateRequestListingCommand } from "./request-listing.js"

export const organizationTemplateCommand = new Command("template")
  .description("Manage templates owned by an organization")
  .addCommand(organizationTemplateListCommand)
  .addCommand(organizationTemplateInfoCommand)
  .addCommand(organizationTemplateRequestListingCommand)
  .addCommand(organizationTemplateAddCommand)
