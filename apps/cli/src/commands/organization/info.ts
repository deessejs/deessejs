import { command } from "@/lib/command.js"
import type { Organization } from "@/api/organizations.js"
import {
  commandOutput,
  json,
  text,
  success,
  type Outcome,
  type Invocation,
} from "@/output/lifecycle.js"
import { formatOrganizationInfo } from "@/output/table.js"
import { organizationRejection } from "@/commands/organization/shared.js"
import {
  getOrganizationRole,
  listOrganizations,
} from "@/api/organizations.js"
import { inaccessibleOrganization, signedInToken } from "@/commands/organization/shared.js"

const output = commandOutput<
  Outcome<{ organization: Organization & { role: string } }>
>({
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
  handler: async (_context: Invocation, slug: string) => {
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
