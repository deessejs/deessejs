import { Command } from "commander"
import ora from "ora"

import {
  getOrganizationRole,
  listOrganizations,
  type Organization,
} from "../../api/organizations.js"
import { printJson } from "../../output/index.js"
import { printOrganizationInfo } from "../../output/table.js"
import {
  inaccessibleOrganization,
  isJsonOutput,
  reportAction,
  reportError,
  signedInToken,
  type JsonOption,
} from "./shared.js"

type OrganizationSummary = Organization & { role: string }

export const organizationInfoCommand = new Command("info")
  .description("Show details for one of your organizations")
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
      : ora("Fetching organization...").start()
    const organization = await reportAction<OrganizationSummary>(
      async () => {
        const memberships = await listOrganizations(token)
        const memberOrganization = memberships.find(
          (item) => item.slug === slug
        )
        if (!memberOrganization) throw inaccessibleOrganization()
        const role = await getOrganizationRole(memberOrganization.id, token)
        return { ...memberOrganization, role } satisfies OrganizationSummary
      },
      isJsonOutput(options),
      spinner
    )

    if (isJsonOutput(options)) {
      printJson({ organization })
    } else {
      printOrganizationInfo(organization)
    }
  })
