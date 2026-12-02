import { command } from "../../lib/command.js"
import { clearResponseCache } from "../../cache/index.js"
import type { ExecuteCacheClear } from "./cache.types.js"
import {
  commandOutput,
  json,
  success,
  text,
  type OutcomeOf,
  textOnly,
} from "../../output/lifecycle.js"

const output = commandOutput<OutcomeOf<ExecuteCacheClear>>({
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

export const cacheClearCommand = command({
  name: "clear",
  output: textOnly(output),
  handler: () => success(clearResponseCache()),
}).description(
  "Clear cached template catalog responses (authentication is preserved)"
)
