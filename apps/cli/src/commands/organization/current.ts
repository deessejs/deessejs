import { command } from "@/lib/command.js"
import type { Organization } from "@/api/organizations.js"
import {
  commandOutput,
  json,
  text,
  success,
  type Outcome,
} from "@/output/lifecycle.js"
import { formatOrganizationInfo } from "@/output/table.js"
import { organizationRejection } from "@/commands/organization/shared.js"
import {
  getActiveOrganizationId,
  getOrganizationRole,
  listOrganizations,
} from "@/api/organizations.js"
import { activeOrganizationState, signedInToken } from "@/commands/organization/shared.js"

const output = commandOutput<
  Outcome<
    | { status: "unset" }
    | { status: "stale" }
    | { status: "active"; organization: Organization & { role: string } }
  >
>({
  rejection: organizationRejection,
  start: "Checking active organization...",
  success: {
    json,
    text: (r) =>
      text(
        r.status === "active"
          ? "Active organization:\n" + formatOrganizationInfo(r.organization)
          : r.status === "unset"
            ? "No active organization is selected. Run `deessejs organization use <slug>`."
            : "The active organization is no longer available to this account. Select one with `deessejs organization use <slug>`."
      ),
  },
})

export const organizationCurrentCommand = command({
  name: "current",
  output,
  handler: async () => {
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
  },
}).description("Show the active organization for this session")
