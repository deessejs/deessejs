import { Command } from "commander"
import { CliError } from "../../../errors/index.js"
import { printJson } from "../../../output/index.js"
import {
  completeBeforePrint,
  isJsonOutput,
  type JsonOption,
} from "../shared.js"
import { runOrganizationTemplateAction } from "./shared.js"

export const organizationTemplateRequestListingCommand = new Command(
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
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(
    async (organizationSlug: string, slug: string, options: JsonOption) => {
      await runOrganizationTemplateAction(
        options,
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
            if (isJsonOutput(options)) printJson({ submission })
            else
              console.log(
                `Catalog listing request submitted for ${slug} at ${submission.sourceCommit}.`
              )
          })
        }
      )
    }
  )
