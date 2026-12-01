import { Command } from "commander"
import { printJson } from "../../../output/index.js"
import { printOrganizationTemplatesTable } from "../../../output/table.js"
import {
  completeBeforePrint,
  isJsonOutput,
  type JsonOption,
} from "../shared.js"
import { runOrganizationTemplateAction } from "./shared.js"

export const organizationTemplateListCommand = new Command("list")
  .description("List templates owned by an organization")
  .argument("<organization-slug>", "organization slug")
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(async (organizationSlug: string, options: JsonOption) => {
    await runOrganizationTemplateAction(
      options,
      "Fetching organization templates...",
      async (client, complete) => {
        const { templates } = await client.organization.templates.list({
          organizationSlug,
        })
        completeBeforePrint(complete, () => {
          if (isJsonOutput(options)) printJson({ templates })
          else printOrganizationTemplatesTable(templates)
        })
      }
    )
  })
