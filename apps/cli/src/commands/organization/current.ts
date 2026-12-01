import { Command } from "commander"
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
  isJsonOutput,
  reportAction,
  reportError,
  signedInToken,
  type JsonOption,
} from "./shared.js"

export const organizationCurrentCommand = new Command("current")
  .description("Show the active organization for this session")
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(async (options: JsonOption) => {
    let token: string
    try {
      token = signedInToken()
    } catch (error) {
      reportError(error, isJsonOutput(options))
    }

    const spinner = isJsonOutput(options)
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
      isJsonOutput(options),
      spinner
    )

    if (isJsonOutput(options)) {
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
