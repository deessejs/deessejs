import { success } from "../../output/lifecycle.js"
import {
  getActiveOrganizationId,
  getOrganizationRole,
  listOrganizations,
} from "../../api/organizations.js"
import { activeOrganizationState, signedInToken } from "./shared.js"

export async function executeOrganizationCurrent() {
  const token = signedInToken()
  const [activeOrganizationId, organizations] = await Promise.all([
    getActiveOrganizationId(token),
    listOrganizations(token),
  ])
  const state = activeOrganizationState(activeOrganizationId, organizations)
  if (state.status !== "active") return success(state)
  const role = await getOrganizationRole(state.organization.id, token)
  return success({
    status: "active" as const,
    organization: { ...state.organization, role },
  })
}
