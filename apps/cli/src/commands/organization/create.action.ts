import { success } from "../../output/lifecycle.js"
import { createAuthenticatedORPCClient } from "../../api/client.js"
import { organizationSlugFromName } from "../../utils/organization-slug.js"
import { signedInToken } from "./shared.js"

export async function executeOrganizationCreate(_: unknown, name: string) {
  const organization = await createAuthenticatedORPCClient(
    signedInToken()
  ).organization.create({ name, slug: organizationSlugFromName(name) })
  return success({ organization })
}
