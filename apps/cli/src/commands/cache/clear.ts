import { command } from "../../lib/command.js"
import { executeCacheClear } from "./clear.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
  textOnly,
} from "../../output/lifecycle.js"
const output = commandOutput<OutcomeOf<typeof executeCacheClear>>({
  success: {
    json,
    text: (n) =>
      text(
        n === 0
          ? "No cached responses to clear."
          : `Cleared ${n} cached response${n === 1 ? "" : "s"}.`
      ),
  },
})

export const cacheClearCommand = command(
  "clear",
  executeCacheClear,
  textOnly(output)
).description(
  "Clear cached template catalog responses (authentication is preserved)"
)
