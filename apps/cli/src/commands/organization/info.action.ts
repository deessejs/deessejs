import { success } from "../../output/lifecycle.js"
import { getOrganizationRole, listOrganizations } from "../../api/organizations.js"
import { inaccessibleOrganization, signedInToken } from "./shared.js"

export async function executeOrganizationInfo(_: unknown, slug: string) {
  const token = signedInToken()
  const memberships = await listOrganizations(token)
  const memberOrganization = memberships.find((item) => item.slug === slug)
  if (!memberOrganization) throw inaccessibleOrganization()
  const role = await getOrganizationRole(memberOrganization.id, token)
  return success({ organization: { ...memberOrganization, role } })
}
