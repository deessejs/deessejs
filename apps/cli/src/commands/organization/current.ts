import { outputCommand, type OutputOptions } from "../../lib/output-command.js"
import ora from "ora"

import {
  getActiveOrganizationId,
  getOrganizationRole,
  listOrganizations,
} from "../../api/organizations.js"
import { printJson } from "../../output/index.js"
import { printOrganizationInfo } from "../../output/table.js"
import {
  activeOrganizationState,
  reportAction,
  reportError,
  signedInToken,
} from "./shared.js"

export const organizationCurrentCommand = outputCommand("current")
  .description("Show the active organization for this session")
  .action(async (options: OutputOptions) => {
    const json = options.selection.format === "json"
    let token: string
    try {
      token = signedInToken()
    } catch (error) {
      reportError(error, json)
    }

    const spinner = json
      ? null
      : ora("Checking active organization...").start()
    const result = await reportAction(
      async () => {
        const [activeOrganizationId, organizations] = await Promise.all([
          getActiveOrganizationId(token),
          listOrganizations(token),
        ])
        const state = activeOrganizationState(
          activeOrganizationId,
          organizations
        )
        if (state.status !== "active") return state
        const role = await getOrganizationRole(state.organization.id, token)
        return {
          status: "active" as const,
          organization: { ...state.organization, role },
        }
      },
      json,
      spinner
    )

    if (json) {
      printJson(result)
    } else if (result.status === "active") {
      console.log("Active organization:")
      printOrganizationInfo(result.organization)
    } else if (result.status === "unset") {
      console.log(
        "No active organization is selected. Run `deessejs organization use <slug>`."
      )
    } else {
      console.log(
        "The active organization is no longer available to this account. Select one with `deessejs organization use <slug>`."
      )
    }
  })
