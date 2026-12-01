import { Command } from "commander"
import ora from "ora"

import { getActiveOrganizationId, listOrganizations } from "../../api/organizations.js"
import { printJson } from "../../output/index.js"
import { printOrganizationsTable } from "../../output/table.js"
import {
  activeOrganizationState,
  isJsonOutput,
  reportAction,
  reportError,
  signedInToken,
  type JsonOption,
} from "./shared.js"

export const organizationListCommand = new Command("list")
  .description("List your organizations")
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
      : ora("Fetching organizations...").start()
    const result = await reportAction(
      async () => {
        const [organizations, activeOrganizationId] = await Promise.all([
          listOrganizations(token),
          getActiveOrganizationId(token),
        ])
        const state = activeOrganizationState(
          activeOrganizationId,
          organizations
        )
        return {
          organizations: organizations.map((organization) => ({
            ...organization,
            active:
              state.status === "active" &&
              state.organization.id === organization.id,
          })),
          activeOrganizationStatus: state.status,
        }
      },
      isJsonOutput(options),
      spinner
    )
    if (isJsonOutput(options)) {
      printJson(result)
    } else {
      printOrganizationsTable(result.organizations)
      if (result.activeOrganizationStatus === "unset") {
        console.log(
          "No active organization is selected. Run `deessejs organization use <slug>`."
        )
      } else if (result.activeOrganizationStatus === "stale") {
        console.log(
          "The active organization is no longer available. Select one with `deessejs organization use <slug>`."
        )
      }
    }
  })
