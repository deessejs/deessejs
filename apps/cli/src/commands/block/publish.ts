import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  diagnostic,
  type OutcomeOf,
  messageOf,
} from "../../output/lifecycle.js"
import { CliError } from "../../errors/index.js"
import { formatError } from "../../output/index.js"
import { executeBlockPublish } from "../template/publish.action.js"

const output = commandOutput<OutcomeOf<typeof executeBlockPublish>>({
  success: {
    json: (r) => json(r.result),
    text: ({ slug, result }) =>
      text(
        `${result.alreadyPublished ? "Already published" : "Published"} ${slug}@${result.version}`
      ),
  },
  rejection: {
    json: (e) =>
      json({
        ok: false,
        command: "block publish",
        code: "publish_failed",
        message: messageOf(e),
      }),
    text: (e) =>
      diagnostic(
        e instanceof CliError ? formatError(e) : "Error: " + messageOf(e)
      ),
  },
})

export const blockPublishCommand = command("publish", executeBlockPublish, output)
  .description("Publish this local block as an immutable managed release")
  .requiredOption("--slug <slug>", "block registry slug")
  .requiredOption("--destination <destination>", "deessejs or an organization slug")
