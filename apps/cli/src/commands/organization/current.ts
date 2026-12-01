import { command } from "../../lib/command.js"
import { executeOrganizationCurrent } from "./current.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
} from "../../output/lifecycle.js"
import { formatOrganizationInfo } from "../../output/table.js"
import { organizationRejection } from "./shared.js"
const output = commandOutput<OutcomeOf<typeof executeOrganizationCurrent>>({
  rejection: organizationRejection,
  start: "Checking active organization...",
  success: {
    json,
    text: (r) =>
      text(
        r.status === "active"
          ? "Active organization:\n" + formatOrganizationInfo(r.organization)
          : r.status === "unset"
            ? "No active organization is selected. Run `deessejs organization use <slug>`."
            : "The active organization is no longer available to this account. Select one with `deessejs organization use <slug>`."
      ),
  },
})

export const organizationCurrentCommand = command(
  "current",
  executeOrganizationCurrent,
  output
).description("Show the active organization for this session")
