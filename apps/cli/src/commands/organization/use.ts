import { outputCommand, type OutputOptions } from "../../lib/output-command.js"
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
  reportAction,
  reportError,
  signedInToken,
} from "./shared.js"

export const organizationUseCommand = outputCommand("use")
  .description("Set the active organization for this session")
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
      json,
      spinner
    )

    if (json) {
      printJson({ status: "active", organization })
    } else {
      console.log(
        `Active organization: ${organization.name} (${organization.slug}).`
      )
    }
  })
