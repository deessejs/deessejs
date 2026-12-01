import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type OutcomeOf,
  textOnly,
} from "../../output/lifecycle.js"
import { clearResponseCache } from "../../cache/index.js"
function run() {
  return success(clearResponseCache())
}
const output = commandOutput<OutcomeOf<typeof run>>({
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
  run,
  textOnly(output)
).description(
  "Clear cached template catalog responses (authentication is preserved)"
)
