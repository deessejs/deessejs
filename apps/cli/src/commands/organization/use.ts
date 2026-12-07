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
import { organizationRejection } from "@/commands/organization/shared.js"
import {
  getActiveOrganizationId,
  listOrganizations,
  setActiveOrganization,
} from "@/api/organizations.js"
import {
  cannotSelectOrganization,
  inaccessibleOrganization,
  signedInToken,
} from "@/commands/organization/shared.js"

const output = commandOutput<
  Outcome<{ status: "active"; organization: Organization }>
>({
  rejection: organizationRejection,
  start: "Selecting organization...",
  success: {
    json,
    text: ({ organization: o }) =>
      text(`Active organization: ${o.name} (${o.slug}).`),
  },
})

export const organizationUseCommand = command({
  name: "use",
  output,
  handler: async (_context: Invocation, slug: string) => {
    const token = signedInToken()
    const organizations = await listOrganizations(token)
    const organization = organizations.find((item) => item.slug === slug)
    if (!organization) throw inaccessibleOrganization()
    await setActiveOrganization(organization.id, token)
    if ((await getActiveOrganizationId(token)) !== organization.id) {
      throw cannotSelectOrganization()
    }
    return success({ status: "active", organization })
  },
})
  .description("Set the active organization for this session")
  .argument("<slug>", "organization slug")
