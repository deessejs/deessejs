import { outputCommand, type OutputOptions } from "../../lib/output-command.js"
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
  reportAction,
  reportError,
  signedInToken,
} from "./shared.js"

type OrganizationSummary = Organization & { role: string }

export const organizationInfoCommand = outputCommand("info")
  .description("Show details for one of your organizations")
  .argument("<slug>", "organization slug")
  .action(async (slug: string, options: OutputOptions) => {
    const json = options.selection.format === "json"
    let token: string
    try {
      token = signedInToken()
    } catch (error) {
      reportError(error, json)
    }

    const spinner = json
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
      json,
      spinner
    )

    if (json) {
      printJson({ organization })
    } else {
      printOrganizationInfo(organization)
    }
  })
