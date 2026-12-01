import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type OutcomeOf,
} from "../../output/lifecycle.js"
import {
  getActiveOrganizationId,
  listOrganizations,
} from "../../api/organizations.js"
import { formatOrganizationsTable } from "../../output/table.js"
import {
  activeOrganizationState,
  organizationRejection,
  signedInToken,
} from "./shared.js"

async function run() {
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
const output = commandOutput<OutcomeOf<typeof run>>({
  rejection: organizationRejection,
  start: "Fetching organizations...",
  success: {
    json,
    text: (r) =>
      text(
        formatOrganizationsTable(r.organizations) +
          (r.activeOrganizationStatus === "unset"
            ? "No active organization is selected. Run `deessejs organization use <slug>`."
            : r.activeOrganizationStatus === "stale"
              ? "The active organization is no longer available. Select one with `deessejs organization use <slug>`."
              : "")
      ),
  },
})

export const organizationListCommand = command("list", run, output).description(
  "List your organizations"
)
