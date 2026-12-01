import { success } from "../../../output/lifecycle.js"
import { CliError } from "../../../errors/index.js"
import { organizationClient } from "./shared.js"

export async function executeOrganizationTemplateInfo(
  _: unknown,
  organizationSlug: string,
  slug: string
) {
  const client = organizationClient()
  const { templates } = await client.organization.templates.list({
    organizationSlug,
  })
  const template = templates.find((item) => item.slug === slug)
  if (!template)
    throw new CliError(
      "organization_api_error",
      `Template "${slug}" not found in organization "${organizationSlug}".`
    )
  return success({ template })
}
