import { command } from "../lib/command.js"
import {
  commandOutput,
  json,
  text,
  diagnostic,
  type OutcomeOf,
} from "../output/lifecycle.js"
import {
  executeUpdateAction,
  formatHumanResult,
} from "./update/execute-update.action.js"
const output = commandOutput<OutcomeOf<typeof executeUpdateAction>>({
  success: { json, text: (r) => text(formatHumanResult(r)) },
  failure: {
    json,
    text: (r) =>
      "status" in r
        ? text(formatHumanResult(r))
        : diagnostic("Update check failed: " + r.message),
  },
})
export const updateCommand = command(
  "update",
  executeUpdateAction,
  output
)
  .alias("upgrade")
  .description("Check for updates and update a recognized global install")
