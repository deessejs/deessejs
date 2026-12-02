import { command } from "../../../lib/command.js"
import type { ExecuteOrganizationTemplateList } from "./template.types.js"
import {
  commandOutput,
  json,
  text,
  success,
  type OutcomeOf,
} from "../../../output/lifecycle.js"
import { formatOrganizationTemplatesTable } from "../../../output/table.js"
import { organizationRejection } from "../shared.js"
import { organizationClient } from "./shared.js"

const output = commandOutput<OutcomeOf<ExecuteOrganizationTemplateList>>({
  rejection: organizationRejection,
  start: "Fetching organization templates...",
  success: {
    json,
    text: ({ templates }) => text(formatOrganizationTemplatesTable(templates)),
  },
})

export const organizationTemplateListCommand = command({
  name: "list",
  output,
  handler: async (_: unknown, organizationSlug: string) => {
    const client = organizationClient()
    const { templates } = await client.organization.templates.list({
      organizationSlug,
    })
    return success({ templates })
  },
})
  .description("List templates owned by an organization")
  .argument("<organization-slug>", "organization slug")
