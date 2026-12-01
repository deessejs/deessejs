import { command } from "../../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  textOnly,
  type OutcomeOf,
} from "../../../output/lifecycle.js"
import { executeTemplateVersionMinor } from "./version.action.js"

const output = textOnly(
  commandOutput<OutcomeOf<typeof executeTemplateVersionMinor>>({
    success: {
      json,
      text: (r) =>
        text(`Updated deesse-template.json: ${r.previousVersion} -> ${r.version}`),
    },
  })
)

export const templateVersionMinorCommand = command(
  "minor",
  executeTemplateVersionMinor,
  output
).description("Bump the local template version by one minor release")
