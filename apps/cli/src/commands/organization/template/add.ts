import { command } from "@/lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type Outcome,
  type Invocation,
} from "@/output/lifecycle.js"
import type { OrganizationTemplateCategoryV1Type } from "@workspace/contracts/v1"
import { makeCliError } from "@/errors/index.js"
import {
  collectLabel,
  isRecordWithCode,
  organizationRejection,
} from "@/commands/organization/shared.js"
import { organizationClient } from "@/commands/organization/template/shared.js"

const output = commandOutput<
  Outcome<{
    template: { id: string; slug: string; name: string }
    ownership: "organization"
    publication: "unpublished"
    organizationSlug: string
  }>
>({
  rejection: organizationRejection,
  start: "Adding organization template...",
  success: {
    json: ({ template, ownership, publication }) =>
      json({ template, ownership, publication }),
    text: ({ template, organizationSlug }) =>
      text(
        `Added ${template.name} (${template.slug}) to ${organizationSlug}. It is organization-owned and not publicly published.`
      ),
  },
})

export const organizationTemplateAddCommand = command({
  name: "add",
  output,
  handler: async (
    _context: Invocation,
    organizationSlug: string,
    options: {
      slug: string
      name: string
      repository?: string
      source: "github" | "managed"
      description?: string
      category: OrganizationTemplateCategoryV1Type
      label?: string[]
      license?: string
    }
  ) => {
    const client = organizationClient()
    let template: Awaited<
      ReturnType<typeof client.organization.templates.create>
    >
    try {
      template = await client.organization.templates.create({
        organizationSlug,
        slug: options.slug,
        name: options.name,
        sourceType: options.source,
        ...(options.repository ? { repositoryUrl: options.repository } : {}),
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
        throw makeCliError(
          "organization_api_error",
          "Only organization owners and admins can add templates.",
          "Ask an organization owner or admin to run this command."
        )
      }
      throw error
    }
    return success({
      template,
      ownership: "organization",
      publication: "unpublished",
      organizationSlug,
    })
  },
})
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
