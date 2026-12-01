import { command } from "../../lib/command.js"
import { executeTemplateReleases, formatRelease } from "./releases.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
  messageOf,
  diagnostic,
} from "../../output/lifecycle.js"
const output = commandOutput<OutcomeOf<typeof executeTemplateReleases>>({
  success: {
    json,
    text: ({ releases }) =>
      text(
        releases.map(formatRelease).join("\n") ||
          "No ready managed releases found."
      ),
  },
  rejection: {
    json: (e) =>
      json({
        ok: false,
        command: "template releases",
        code: "release_list_failed",
        message: messageOf(e),
      }),
    text: (e) => diagnostic("Error: " + messageOf(e)),
  },
})

export const releasesCommand = command("releases", executeTemplateReleases, output)
  .description("List ready managed template and block releases")
  .argument("[slug]", "filter to one template or block slug")
  .option("--organization <slug>", "list releases owned by an organization")
