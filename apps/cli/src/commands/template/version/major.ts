import { command } from "../../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  textOnly,
  type OutcomeOf,
} from "../../../output/lifecycle.js"
import { executeTemplateVersionMajor } from "./version.action.js"

const output = textOnly(
  commandOutput<OutcomeOf<typeof executeTemplateVersionMajor>>({
    success: {
      json,
      text: (r) =>
        text(`Updated deesse-template.json: ${r.previousVersion} -> ${r.version}`),
    },
  })
)

export const templateVersionMajorCommand = command(
  "major",
  executeTemplateVersionMajor,
  output
).description("Bump the local template version by one major release")
