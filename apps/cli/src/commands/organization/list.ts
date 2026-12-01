import { outputCommand, type OutputOptions } from "../../lib/output-command.js"
import ora from "ora"

import { getActiveOrganizationId, listOrganizations } from "../../api/organizations.js"
import { printJson } from "../../output/index.js"
import { printOrganizationsTable } from "../../output/table.js"
import {
  activeOrganizationState,
  reportAction,
  reportError,
  signedInToken,
} from "./shared.js"

export const organizationListCommand = outputCommand("list")
  .description("List your organizations")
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
      json,
      spinner
    )
    if (json) {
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
