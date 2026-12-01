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
  setActiveOrganization,
} from "../../api/organizations.js"
import {
  cannotSelectOrganization,
  inaccessibleOrganization,
  organizationRejection,
  signedInToken,
} from "./shared.js"

async function run(_: unknown, slug: string) {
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
const output = commandOutput<OutcomeOf<typeof run>>({
  rejection: organizationRejection,
  start: "Selecting organization...",
  success: {
    json,
    text: ({ organization: o }) =>
      text(`Active organization: ${o.name} (${o.slug}).`),
  },
})

export const organizationUseCommand = command("use", run, output)
  .description("Set the active organization for this session")
  .argument("<slug>", "organization slug")
