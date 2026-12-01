import { Command } from "commander"
import ora from "ora"

import { createAuthenticatedORPCClient, type ORPCClient } from "../../api/client.js"
import type { Organization } from "../../api/organizations.js"
import { printJson } from "../../output/index.js"
import { organizationSlugFromName } from "../../utils/organization-slug.js"
import {
  isJsonOutput,
  reportAction,
  reportError,
  signedInToken,
  type JsonOption,
} from "./shared.js"

export const organizationCreateCommand = new Command("create")
  .description("Create an organization")
  .argument("<name>", "organization display name")
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(async (name: string, options: JsonOption) => {
    let client: ORPCClient
    try {
      client = createAuthenticatedORPCClient(signedInToken())
    } catch (error) {
      reportError(error, isJsonOutput(options))
    }

    const spinner = isJsonOutput(options)
      ? null
      : ora("Creating organization...").start()
    const organization = await reportAction<Organization>(
      () =>
        client.organization.create({
          name,
          slug: organizationSlugFromName(name),
        }),
      isJsonOutput(options),
      spinner
    )
    if (isJsonOutput(options)) {
      printJson({ organization })
    } else {
      console.log(`Created ${organization.name} (${organization.slug}).`)
    }
  })
