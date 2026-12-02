import { command } from "@/lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type Outcome,
  type Invocation,
} from "@/output/lifecycle.js"
import { formatOrganizationTemplatesTable } from "@/output/table.js"
import { organizationRejection } from "@/commands/organization/shared.js"
import { organizationClient } from "@/commands/organization/template/shared.js"
import type { OrganizationTemplateV1Type } from "@workspace/contracts/v1"

const output = commandOutput<
  Outcome<{ templates: OrganizationTemplateV1Type[] }>
>({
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
  handler: async (_context: Invocation, organizationSlug: string) => {
    const client = organizationClient()
    const { templates } = await client.organization.templates.list({
      organizationSlug,
    })
    return success({ templates })
  },
})
  .description("List templates owned by an organization")
  .argument("<organization-slug>", "organization slug")
