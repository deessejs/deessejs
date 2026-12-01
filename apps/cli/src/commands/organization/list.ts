import { command } from "../../lib/command.js"
import { executeOrganizationList } from "./list.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
} from "../../output/lifecycle.js"
import { formatOrganizationsTable } from "../../output/table.js"
import { organizationRejection } from "./shared.js"
const output = commandOutput<OutcomeOf<typeof executeOrganizationList>>({
  rejection: organizationRejection,
  start: "Fetching organizations...",
  success: {
    json,
    text: (r) =>
      text(
        formatOrganizationsTable(r.organizations) +
          (r.activeOrganizationStatus === "unset"
            ? "No active organization is selected. Run `deessejs organization use <slug>`."
            : r.activeOrganizationStatus === "stale"
              ? "The active organization is no longer available. Select one with `deessejs organization use <slug>`."
              : "")
      ),
  },
})

export const organizationListCommand = command("list", executeOrganizationList, output).description(
  "List your organizations"
)
