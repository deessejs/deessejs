import { outputCommand, type OutputOptions } from "../../../lib/output-command.js"
import { printJson } from "../../../output/index.js"
import { printOrganizationTemplatesTable } from "../../../output/table.js"
import { completeBeforePrint } from "../shared.js"
import { runOrganizationTemplateAction } from "./shared.js"

export const organizationTemplateListCommand = outputCommand("list")
  .description("List templates owned by an organization")
  .argument("<organization-slug>", "organization slug")
  .action(async (organizationSlug: string, options: OutputOptions) => {
    const json = options.selection.format === "json"
    await runOrganizationTemplateAction(
      json,
      "Fetching organization templates...",
      async (client, complete) => {
        const { templates } = await client.organization.templates.list({
          organizationSlug,
        })
        completeBeforePrint(complete, () => {
          if (json) printJson({ templates })
          else printOrganizationTemplatesTable(templates)
        })
      }
    )
  })
