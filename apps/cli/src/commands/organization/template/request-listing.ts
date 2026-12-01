import { outputCommand, type OutputOptions } from "../../../lib/output-command.js"
import { CliError } from "../../../errors/index.js"
import { printJson } from "../../../output/index.js"
import { completeBeforePrint } from "../shared.js"
import { runOrganizationTemplateAction } from "./shared.js"

export const organizationTemplateRequestListingCommand = outputCommand(
  "request-listing"
)
  .description(
    "Request review for an organization template in the public catalog"
  )
  .argument("<organization-slug>", "organization slug")
  .argument("<template-slug>", "template slug")
  .requiredOption(
    "--confirm-distribution-rights",
    "confirm that the organization may distribute this template"
  )
  .action(
    async (organizationSlug: string, slug: string, options: OutputOptions) => {
      const json = options.selection.format === "json"
      await runOrganizationTemplateAction(
        json,
        "Submitting catalog listing request...",
        async (client, complete) => {
          const { templates } = await client.organization.templates.list({
            organizationSlug,
          })
          const template = templates.find((item) => item.slug === slug)
          if (!template)
            throw new CliError(
              "organization_api_error",
              `Template "${slug}" not found in organization "${organizationSlug}".`
            )
          const submission = await client.organization.templates.submit({
            organizationSlug,
            templateId: template.id,
            distributionRightsConfirmed: true,
          })
          completeBeforePrint(complete, () => {
            if (json) printJson({ submission })
            else
              console.log(
                `Catalog listing request submitted for ${slug} at ${submission.sourceCommit}.`
              )
          })
        }
      )
    }
  )
