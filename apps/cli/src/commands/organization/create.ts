import { command } from "../../lib/command.js"
import { executeOrganizationCreate } from "./create.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
} from "../../output/lifecycle.js"
import { organizationRejection } from "./shared.js"
const output = commandOutput<OutcomeOf<typeof executeOrganizationCreate>>({
  rejection: organizationRejection,
  start: "Creating organization...",
  success: {
    json,
    text: ({ organization: o }) => text(`Created ${o.name} (${o.slug}).`),
  },
})

export const organizationCreateCommand = command("create", executeOrganizationCreate, output)
  .description("Create an organization")
  .argument("<name>", "organization display name")
