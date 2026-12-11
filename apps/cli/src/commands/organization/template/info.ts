import { command } from "@/lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type Outcome,
  type Invocation,
} from "@/output/lifecycle.js"
import { makeCliError } from "@/errors/index.js"
import type { OrganizationTemplateV1Type } from "@workspace/contracts/v1"
import { formatOrganizationTemplateInfo, organizationClient } from "@/commands/organization/template/shared.js"

import { organizationRejection } from "@/commands/organization/shared.js"

const output = commandOutput<Outcome<{ template: OrganizationTemplateV1Type }>>(
  {
    rejection: organizationRejection,
    start: "Fetching organization template...",
    success: {
      json,
      text: ({ template }) => text(formatOrganizationTemplateInfo(template)),
    },
  }
)

export const organizationTemplateInfoCommand = command({
  name: "info",
  output,
  handler: async (
    _context: Invocation,
    organizationSlug: string,
    slug: string
  ) => {
    const client = organizationClient()
    const { templates } = await client.organization.templates.list({
      organizationSlug,
    })
    const template = templates.find((item) => item.slug === slug)
    if (!template)
      throw makeCliError(
        "organization_api_error",
        `Template "${slug}" not found in organization "${organizationSlug}".`
      )
    return success({ template })
  },
})
  .description("Show an organization-owned template")
  .argument("<organization-slug>", "organization slug")
  .argument("<template-slug>", "template slug")
