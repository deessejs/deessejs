import { command } from "../../lib/command.js"
import type { ExecuteOrganizationCreate } from "./organization.types.js"
import {
  commandOutput,
  json,
  text,
  success,
  type OutcomeOf,
} from "../../output/lifecycle.js"
import { organizationRejection } from "./shared.js"
import { createAuthenticatedORPCClient } from "../../api/client.js"
import { organizationSlugFromName } from "../../utils/organization-slug.js"
import { signedInToken } from "./shared.js"

const output = commandOutput<OutcomeOf<ExecuteOrganizationCreate>>({
  rejection: organizationRejection,
  start: "Creating organization...",
  success: {
    json,
    text: ({ organization: o }) => text(`Created ${o.name} (${o.slug}).`),
  },
})

export const organizationCreateCommand = command({
  name: "create",
  output,
  handler: async (_: unknown, name: string) => {
    const organization = await createAuthenticatedORPCClient(
      signedInToken()
    ).organization.create({ name, slug: organizationSlugFromName(name) })
    return success({ organization })
  },
})
  .description("Create an organization")
  .argument("<name>", "organization display name")
