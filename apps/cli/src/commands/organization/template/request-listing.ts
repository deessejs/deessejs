import { command } from "@/lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type Outcome,
  type Invocation,
} from "@/output/lifecycle.js"
import { organizationRejection } from "@/commands/organization/shared.js"
import { makeCliError } from "@/errors/index.js"
import { organizationClient } from "@/commands/organization/template/shared.js"

const output = commandOutput<
  Outcome<{ submission: { id: string; sourceCommit: string }; slug: string }>
>({
  rejection: organizationRejection,
  start: "Submitting catalog listing request...",
  success: {
    json: ({ submission }) => json({ submission }),
    text: ({ submission, slug }) =>
      text(
        `Catalog listing request submitted for ${slug} at ${submission.sourceCommit}.`
      ),
  },
})

export const organizationTemplateRequestListingCommand = command({
  name: "request-listing",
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
    const submission = await client.organization.templates.submit({
      organizationSlug,
      templateId: template.id,
      distributionRightsConfirmed: true,
    })
    return success({ submission, slug })
  },
})
  .description(
    "Request review for an organization template in the public catalog"
  )
  .argument("<organization-slug>", "organization slug")
  .argument("<template-slug>", "template slug")
  .requiredOption(
    "--confirm-distribution-rights",
    "confirm that the organization may distribute this template"
  )
