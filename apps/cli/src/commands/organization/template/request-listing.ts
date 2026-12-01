import { command } from "../../../lib/command.js"
import { executeOrganizationTemplateRequestListing } from "./request-listing.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
} from "../../../output/lifecycle.js"
import { organizationRejection } from "../shared.js"

const output = commandOutput<OutcomeOf<typeof executeOrganizationTemplateRequestListing>>({
  rejection: organizationRejection,
  start: "Submitting catalog listing request...",
  success: {
    json: ({ submission }) => json({ submission }),
    text: ({ submission, slug }) =>
      text(
        `Catalog listing request submitted for ${slug} at ${submission.sourceCommit}.`
      ),
  },
})

export const organizationTemplateRequestListingCommand = command(
  "request-listing",
  executeOrganizationTemplateRequestListing,
  output
)
  .description(
    "Request review for an organization template in the public catalog"
  )
  .argument("<organization-slug>", "organization slug")
  .argument("<template-slug>", "template slug")
  .requiredOption(
    "--confirm-distribution-rights",
    "confirm that the organization may distribute this template"
  )
