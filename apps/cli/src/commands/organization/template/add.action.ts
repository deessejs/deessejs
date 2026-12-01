import { success } from "../../../output/lifecycle.js"
import { CliError } from "../../../errors/index.js"
import type { OrganizationTemplateCategoryV1Type } from "@workspace/contracts/v1"
import { isRecordWithCode } from "../shared.js"
import { organizationClient } from "./shared.js"

type OrganizationTemplateCategory = OrganizationTemplateCategoryV1Type

export async function executeOrganizationTemplateAdd(
  _: unknown,
  organizationSlug: string,
  options: {
    slug: string
    name: string
    repository?: string
    source: "github" | "managed"
    description?: string
    category: OrganizationTemplateCategory
    label?: string[]
    license?: string
  }
) {
  const client = organizationClient()
  let template: Awaited<ReturnType<typeof client.organization.templates.create>>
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
      throw new CliError(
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
}
