import { Command } from "commander"
import { CliError } from "../../../errors/index.js"
import { printJson } from "../../../output/index.js"
import {
  completeBeforePrint,
  isJsonOutput,
  type JsonOption,
} from "../shared.js"
import {
  printOrganizationTemplateInfo,
  runOrganizationTemplateAction,
} from "./shared.js"

export const organizationTemplateInfoCommand = new Command("info")
  .description("Show an organization-owned template")
  .argument("<organization-slug>", "organization slug")
  .argument("<template-slug>", "template slug")
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(
    async (organizationSlug: string, slug: string, options: JsonOption) => {
      await runOrganizationTemplateAction(
        options,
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
            if (isJsonOutput(options)) printJson({ template })
            else printOrganizationTemplateInfo(template)
          })
        }
      )
    }
  )
