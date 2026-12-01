import { success } from "../../output/lifecycle.js"
import {
  getActiveOrganizationId,
  listOrganizations,
  setActiveOrganization,
} from "../../api/organizations.js"
import {
  cannotSelectOrganization,
  inaccessibleOrganization,
  signedInToken,
} from "./shared.js"

export async function executeOrganizationUse(_: unknown, slug: string) {
  const token = signedInToken()
  const organizations = await listOrganizations(token)
  const organization = organizations.find((item) => item.slug === slug)
  if (!organization) throw inaccessibleOrganization()
  await setActiveOrganization(organization.id, token)
  if ((await getActiveOrganizationId(token)) !== organization.id) {
    throw cannotSelectOrganization()
  }
  return success({ status: "active", organization })
}
