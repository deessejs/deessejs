import { Command } from "commander"
import { CliError } from "../../../errors/index.js"
import type { OrganizationTemplateCategoryV1Type } from "@workspace/contracts/v1"
import { printJson } from "../../../output/index.js"
import {
  collectLabel,
  completeBeforePrint,
  isJsonOutput,
  isRecordWithCode,
  type JsonOption,
} from "../shared.js"
import { runOrganizationTemplateAction } from "./shared.js"

type OrganizationTemplateCategory = OrganizationTemplateCategoryV1Type

export const organizationTemplateAddCommand = new Command("add")
  .description("Add a template to an organization")
  .argument("<organization-slug>", "organization slug")
  .requiredOption("--slug <slug>", "template slug")
  .requiredOption("--name <name>", "display name")
  .option("--repository <url>", "public GitHub repository URL")
  .option("--source <source>", "github or managed", "github")
  .option("--description <text>", "template description")
  .requiredOption("--category <category>", "template category")
  .option(
    "--label <label>",
    "template label (repeat for multiple labels)",
    collectLabel,
    []
  )
  .option("--license <license>", "license fallback")
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(
    async (
      organizationSlug: string,
      options: JsonOption & {
        slug: string
        name: string
        repository?: string
        source: "github" | "managed"
        description?: string
        category: OrganizationTemplateCategory
        label?: string[]
        license?: string
      }
    ) => {
      await runOrganizationTemplateAction(
        options,
        "Adding organization template...",
        async (client, complete) => {
          let template: Awaited<
            ReturnType<typeof client.organization.templates.create>
          >
          try {
            template = await client.organization.templates.create({
              organizationSlug,
              slug: options.slug,
              name: options.name,
              sourceType: options.source,
              ...(options.repository
                ? { repositoryUrl: options.repository }
                : {}),
              category: options.category,
              labels: options.label ?? [],
              ...(options.description === undefined
                ? {}
                : { descriptionOverride: options.description }),
              ...(options.license === undefined
                ? {}
                : { licenseFallback: options.license }),
            })
          } catch (error) {
            if (
              isRecordWithCode(error) &&
              error.code === "ORGANIZATION_ACCESS_DENIED"
            ) {
              throw new CliError(
                "organization_api_error",
                "Only organization owners and admins can add templates.",
                "Ask an organization owner or admin to run this command."
              )
            }
            throw error
          }
          completeBeforePrint(complete, () => {
            if (isJsonOutput(options))
              printJson({
                template,
                ownership: "organization",
                publication: "unpublished",
              })
            else
              console.log(
                `Added ${template.name} (${template.slug}) to ${organizationSlug}. It is organization-owned and not publicly published.`
              )
          })
        }
      )
    }
  )
