import { command } from "../../../lib/command.js"
import type { ExecuteOrganizationTemplateInfo } from "./template.types.js"
import {
  commandOutput,
  json,
  text,
  success,
  type OutcomeOf,
} from "../../../output/lifecycle.js"
import { CliError } from "../../../errors/index.js"
import { formatOrganizationTemplateInfo, organizationClient } from "./shared.js"

import { organizationRejection } from "../shared.js"

const output = commandOutput<OutcomeOf<ExecuteOrganizationTemplateInfo>>({
  rejection: organizationRejection,
  start: "Fetching organization template...",
  success: {
    json,
    text: ({ template }) => text(formatOrganizationTemplateInfo(template)),
  },
})

export const organizationTemplateInfoCommand = command({
  name: "info",
  output,
  handler: async (_: unknown, organizationSlug: string, slug: string) => {
    const client = organizationClient()
    const { templates } = await client.organization.templates.list({
      organizationSlug,
    })
    const template = templates.find((item) => item.slug === slug)
    if (!template)
      throw new CliError(
        "organization_api_error",
        `Template "${slug}" not found in organization "${organizationSlug}".`
      )
    return success({ template })
  },
})
  .description("Show an organization-owned template")
  .argument("<organization-slug>", "organization slug")
  .argument("<template-slug>", "template slug")
