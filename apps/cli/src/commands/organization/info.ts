import { command } from "../../lib/command.js"
import type { ExecuteOrganizationInfo } from "./organization.types.js"
import {
  commandOutput,
  json,
  text,
  success,
  type OutcomeOf,
} from "../../output/lifecycle.js"
import { formatOrganizationInfo } from "../../output/table.js"
import { organizationRejection } from "./shared.js"
import { getOrganizationRole, listOrganizations } from "../../api/organizations.js"
import { inaccessibleOrganization, signedInToken } from "./shared.js"

const output = commandOutput<OutcomeOf<ExecuteOrganizationInfo>>({
  rejection: organizationRejection,
  start: "Fetching organization...",
  success: {
    json,
    text: ({ organization: o }) => text(formatOrganizationInfo(o)),
  },
})

export const organizationInfoCommand = command({
  name: "info",
  output,
  handler: async (_: unknown, slug: string) => {
    const token = signedInToken()
    const memberships = await listOrganizations(token)
    const memberOrganization = memberships.find((item) => item.slug === slug)
    if (!memberOrganization) throw inaccessibleOrganization()
    const role = await getOrganizationRole(memberOrganization.id, token)
    return success({ organization: { ...memberOrganization, role } })
  },
})
  .description("Show details for one of your organizations")
  .argument("<slug>", "organization slug")
