import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  diagnostic,
  success,
  type OutcomeOf,
  messageOf,
} from "../../output/lifecycle.js"
import { CliError } from "../../errors/index.js"
import { formatError } from "../../output/index.js"
import { publishManagedRelease } from "../../utils/publish-release.js"

export function createPublishCommand(kind: "template" | "block") {
  async function run(
    _: unknown,
    options: { slug: string; destination: string }
  ) {
    const release = await publishManagedRelease({
      kind,
      slug: options.slug,
      destination: options.destination,
    })
    return success({
      slug: options.slug,
      result: { ok: true, kind, ...release },
    })
  }
  const output = commandOutput<OutcomeOf<typeof run>>({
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
          command: `${kind} publish`,
          code: "publish_failed",
          message: messageOf(e),
        }),
      text: (e) =>
        diagnostic(
          e instanceof CliError ? formatError(e) : "Error: " + messageOf(e)
        ),
    },
  })
  return command("publish", run, output)
    .description(`Publish this local ${kind} as an immutable managed release`)
    .requiredOption("--slug <slug>", `${kind} registry slug`)
    .requiredOption(
      "--destination <destination>",
      "deessejs or an organization slug"
    )
}
export const templatePublishCommand = createPublishCommand("template")
