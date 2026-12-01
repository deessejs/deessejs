import { command } from "../../../lib/command.js"
import { executeOrganizationTemplateList } from "./list.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
} from "../../../output/lifecycle.js"
import { formatOrganizationTemplatesTable } from "../../../output/table.js"
import { organizationRejection } from "../shared.js"
const output = commandOutput<OutcomeOf<typeof executeOrganizationTemplateList>>({
  rejection: organizationRejection,
  start: "Fetching organization templates...",
  success: {
    json,
    text: ({ templates }) => text(formatOrganizationTemplatesTable(templates)),
  },
})

export const organizationTemplateListCommand = command("list", executeOrganizationTemplateList, output)
  .description("List templates owned by an organization")
  .argument("<organization-slug>", "organization slug")
