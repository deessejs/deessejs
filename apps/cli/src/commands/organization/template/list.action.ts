import { success } from "../../../output/lifecycle.js"
import { organizationClient } from "./shared.js"

export async function executeOrganizationTemplateList(
  _: unknown,
  organizationSlug: string
) {
  const client = organizationClient()
  const { templates } = await client.organization.templates.list({
    organizationSlug,
  })
  return success({ templates })
}
