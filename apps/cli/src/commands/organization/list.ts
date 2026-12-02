import { command } from "@/lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type Outcome,
} from "@/output/lifecycle.js"
import { formatOrganizationsTable } from "@/output/table.js"
import { organizationRejection } from "@/commands/organization/shared.js"
import {
  getActiveOrganizationId,
  listOrganizations,
} from "@/api/organizations.js"
import { activeOrganizationState, signedInToken } from "@/commands/organization/shared.js"

const output = commandOutput<
  Outcome<{
    organizations: (Awaited<ReturnType<typeof listOrganizations>>[number] & {
      active: boolean
    })[]
    activeOrganizationStatus: "active" | "stale" | "unset"
  }>
>({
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

export const organizationListCommand = command({
  name: "list",
  output,
  handler: async () => {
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
          state.status === "active" &&
          state.organization.id === organization.id,
      })),
      activeOrganizationStatus: state.status,
    })
  },
}).description("List your organizations")
