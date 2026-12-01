import { success } from "../../output/lifecycle.js"
import {
  getActiveOrganizationId,
  listOrganizations,
} from "../../api/organizations.js"
import { activeOrganizationState, signedInToken } from "./shared.js"

export async function executeOrganizationList() {
  const token = signedInToken()
  const [organizations, activeOrganizationId] = await Promise.all([
    listOrganizations(token),
    getActiveOrganizationId(token),
  ])
  const state = activeOrganizationState(activeOrganizationId, organizations)
  return success({
    organizations: organizations.map((organization) => ({
      ...organization,
      active:
        state.status === "active" && state.organization.id === organization.id,
    })),
    activeOrganizationStatus: state.status,
  })
}
