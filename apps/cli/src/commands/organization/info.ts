import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type OutcomeOf,
} from "../../output/lifecycle.js"
import {
  getOrganizationRole,
  listOrganizations,
} from "../../api/organizations.js"
import { formatOrganizationInfo } from "../../output/table.js"
import {
  inaccessibleOrganization,
  organizationRejection,
  signedInToken,
} from "./shared.js"

async function run(_: unknown, slug: string) {
  const token = signedInToken()

  const memberships = await listOrganizations(token)
  const memberOrganization = memberships.find((item) => item.slug === slug)
  if (!memberOrganization) throw inaccessibleOrganization()
  const role = await getOrganizationRole(memberOrganization.id, token)
  return success({ organization: { ...memberOrganization, role } })
}
const output = commandOutput<OutcomeOf<typeof run>>({
  rejection: organizationRejection,
  start: "Fetching organization...",
  success: {
    json,
    text: ({ organization: o }) => text(formatOrganizationInfo(o)),
  },
})

export const organizationInfoCommand = command("info", run, output)
  .description("Show details for one of your organizations")
  .argument("<slug>", "organization slug")
