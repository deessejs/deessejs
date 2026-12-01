import { command } from "../../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  textOnly,
  type OutcomeOf,
} from "../../../output/lifecycle.js"
import { executeTemplateVersionPatch } from "./version.action.js"

const output = textOnly(
  commandOutput<OutcomeOf<typeof executeTemplateVersionPatch>>({
    success: {
      json,
      text: (r) =>
        text(`Updated deesse-template.json: ${r.previousVersion} -> ${r.version}`),
    },
  })
)

export const templateVersionPatchCommand = command(
  "patch",
  executeTemplateVersionPatch,
  output
).description("Bump the local template version by one patch release")
