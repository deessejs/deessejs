import { command } from "../../../lib/command.js"
import { executeOrganizationTemplateAdd } from "./add.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
} from "../../../output/lifecycle.js"
import { collectLabel } from "../shared.js"
import { organizationRejection } from "../shared.js"

const output = commandOutput<OutcomeOf<typeof executeOrganizationTemplateAdd>>({
  rejection: organizationRejection,
  start: "Adding organization template...",
  success: {
    json: ({ template, ownership, publication }) =>
      json({ template, ownership, publication }),
    text: ({ template, organizationSlug }) =>
      text(
        `Added ${template.name} (${template.slug}) to ${organizationSlug}. It is organization-owned and not publicly published.`
      ),
  },
})

export const organizationTemplateAddCommand = command("add", executeOrganizationTemplateAdd, output)
  .description("Add a template to an organization")
  .argument("<organization-slug>", "organization slug")
  .requiredOption("--slug <slug>", "template slug")
  .requiredOption("--name <name>", "display name")
  .option("--repository <url>", "public GitHub repository URL")
  .option("--source <source>", "github or managed", "github")
  .option("--description <text>", "template description")
  .requiredOption("--category <category>", "template category")
  .option(
    "--label <label>",
    "template label (repeat for multiple labels)",
    collectLabel,
    []
  )
  .option("--license <license>", "license fallback")
