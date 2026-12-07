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
import { createAuthenticatedORPCClient } from "@/api/client.js"
import { organizationSlugFromName } from "@/utils/organization-slug.js"
import { signedInToken } from "@/commands/organization/shared.js"

const output = commandOutput<
  Outcome<{ organization: Organization & { role: string } }>
>({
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
  handler: async (_context: Invocation, name: string) => {
    const organization = await createAuthenticatedORPCClient(
      signedInToken()
    ).organization.create({ name, slug: organizationSlugFromName(name) })
    return success({ organization })
  },
})
  .description("Create an organization")
  .argument("<name>", "organization display name")
