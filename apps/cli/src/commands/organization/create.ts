import { outputCommand, type OutputOptions } from "../../lib/output-command.js"
import ora from "ora"

import { createAuthenticatedORPCClient, type ORPCClient } from "../../api/client.js"
import type { Organization } from "../../api/organizations.js"
import { printJson } from "../../output/index.js"
import { organizationSlugFromName } from "../../utils/organization-slug.js"
import {
  reportAction,
  reportError,
  signedInToken,
} from "./shared.js"

export const organizationCreateCommand = outputCommand("create")
  .description("Create an organization")
  .argument("<name>", "organization display name")
  .action(async (name: string, options: OutputOptions) => {
    const json = options.selection.format === "json"
    let client: ORPCClient
    try {
      client = createAuthenticatedORPCClient(signedInToken())
    } catch (error) {
      reportError(error, json)
    }

    const spinner = json
      ? null
      : ora("Creating organization...").start()
    const organization = await reportAction<Organization>(
      () =>
        client.organization.create({
          name,
          slug: organizationSlugFromName(name),
        }),
      json,
      spinner
    )
    if (json) {
      printJson({ organization })
    } else {
      console.log(`Created ${organization.name} (${organization.slug}).`)
    }
  })
