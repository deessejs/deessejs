import { Command } from "commander"
import ora from "ora"

import {
  getActiveOrganizationId,
  listOrganizations,
  setActiveOrganization,
  type Organization,
} from "../../api/organizations.js"
import { printJson } from "../../output/index.js"
import {
  cannotSelectOrganization,
  inaccessibleOrganization,
  isJsonOutput,
  reportAction,
  reportError,
  signedInToken,
  type JsonOption,
} from "./shared.js"

export const organizationUseCommand = new Command("use")
  .description("Set the active organization for this session")
  .argument("<slug>", "organization slug")
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(async (slug: string, options: JsonOption) => {
    let token: string
    try {
      token = signedInToken()
    } catch (error) {
      reportError(error, isJsonOutput(options))
    }

    const spinner = isJsonOutput(options)
      ? null
      : ora("Selecting organization...").start()
    const organization = await reportAction<Organization>(
      async () => {
        const organizations = await listOrganizations(token)
        const organization = organizations.find((item) => item.slug === slug)
        if (!organization) throw inaccessibleOrganization()
        await setActiveOrganization(organization.id, token)
        if ((await getActiveOrganizationId(token)) !== organization.id) {
          throw cannotSelectOrganization()
        }
        return organization
      },
      isJsonOutput(options),
      spinner
    )

    if (isJsonOutput(options)) {
      printJson({ status: "active", organization })
    } else {
      console.log(
        `Active organization: ${organization.name} (${organization.slug}).`
      )
    }
  })
