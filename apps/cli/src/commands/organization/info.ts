import { command } from "../../lib/command.js"
import { executeOrganizationInfo } from "./info.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
} from "../../output/lifecycle.js"
import { formatOrganizationInfo } from "../../output/table.js"
import { organizationRejection } from "./shared.js"
const output = commandOutput<OutcomeOf<typeof executeOrganizationInfo>>({
  rejection: organizationRejection,
  start: "Fetching organization...",
  success: {
    json,
    text: ({ organization: o }) => text(formatOrganizationInfo(o)),
  },
})

export const organizationInfoCommand = command("info", executeOrganizationInfo, output)
  .description("Show details for one of your organizations")
  .argument("<slug>", "organization slug")
