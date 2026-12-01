import { command } from "../../lib/command.js"
import { executeOrganizationUse } from "./use.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
} from "../../output/lifecycle.js"
import { organizationRejection } from "./shared.js"
const output = commandOutput<OutcomeOf<typeof executeOrganizationUse>>({
  rejection: organizationRejection,
  start: "Selecting organization...",
  success: {
    json,
    text: ({ organization: o }) =>
      text(`Active organization: ${o.name} (${o.slug}).`),
  },
})

export const organizationUseCommand = command("use", executeOrganizationUse, output)
  .description("Set the active organization for this session")
  .argument("<slug>", "organization slug")
