import { outputCommand, type OutputOptions } from "../../../lib/output-command.js"
import { CliError } from "../../../errors/index.js"
import { printJson } from "../../../output/index.js"
import { completeBeforePrint } from "../shared.js"
import {
  printOrganizationTemplateInfo,
  runOrganizationTemplateAction,
} from "./shared.js"

export const organizationTemplateInfoCommand = outputCommand("info")
  .description("Show an organization-owned template")
  .argument("<organization-slug>", "organization slug")
  .argument("<template-slug>", "template slug")
  .action(
    async (organizationSlug: string, slug: string, options: OutputOptions) => {
      const json = options.selection.format === "json"
      await runOrganizationTemplateAction(
        json,
        "Fetching organization template...",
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
          completeBeforePrint(complete, () => {
            if (json) printJson({ template })
            else printOrganizationTemplateInfo(template)
          })
        }
      )
    }
  )
