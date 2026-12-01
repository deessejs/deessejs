import { command } from "../../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type OutcomeOf,
} from "../../../output/lifecycle.js"
import { formatOrganizationTemplatesTable } from "../../../output/table.js"
import { organizationClient } from "./shared.js"

import { organizationRejection } from "../shared.js"

async function run(_: unknown, organizationSlug: string) {
  const client = organizationClient()

  const { templates } = await client.organization.templates.list({
    organizationSlug,
  })
  return success({ templates })
}
const output = commandOutput<OutcomeOf<typeof run>>({
  rejection: organizationRejection,
  start: "Fetching organization templates...",
  success: {
    json,
    text: ({ templates }) => text(formatOrganizationTemplatesTable(templates)),
  },
})

export const organizationTemplateListCommand = command("list", run, output)
  .description("List templates owned by an organization")
  .argument("<organization-slug>", "organization slug")
