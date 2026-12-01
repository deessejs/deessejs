import { command } from "../../../lib/command.js"
import { executeOrganizationTemplateInfo } from "./info.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
} from "../../../output/lifecycle.js"
import { formatOrganizationTemplateInfo } from "./shared.js"

import { organizationRejection } from "../shared.js"

const output = commandOutput<OutcomeOf<typeof executeOrganizationTemplateInfo>>({
  rejection: organizationRejection,
  start: "Fetching organization template...",
  success: {
    json,
    text: ({ template }) => text(formatOrganizationTemplateInfo(template)),
  },
})

export const organizationTemplateInfoCommand = command("info", executeOrganizationTemplateInfo, output)
  .description("Show an organization-owned template")
  .argument("<organization-slug>", "organization slug")
  .argument("<template-slug>", "template slug")
