import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type OutcomeOf,
} from "../../output/lifecycle.js"
import { createAuthenticatedORPCClient } from "../../api/client.js"

import { organizationSlugFromName } from "../../utils/organization-slug.js"
import { organizationRejection, signedInToken } from "./shared.js"

async function run(_: unknown, name: string) {
  const organization = await createAuthenticatedORPCClient(
    signedInToken()
  ).organization.create({ name, slug: organizationSlugFromName(name) })
  return success({ organization })
}
const output = commandOutput<OutcomeOf<typeof run>>({
  rejection: organizationRejection,
  start: "Creating organization...",
  success: {
    json,
    text: ({ organization: o }) => text(`Created ${o.name} (${o.slug}).`),
  },
})

export const organizationCreateCommand = command("create", run, output)
  .description("Create an organization")
  .argument("<name>", "organization display name")
