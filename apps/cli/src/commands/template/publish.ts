import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  diagnostic,
  success,
  type Outcome,
  type Invocation,
  messageOf,
} from "../../output/lifecycle.js"
import { CliError } from "../../errors/index.js"
import { formatError } from "../../output/index.js"
import { publishManagedRelease } from "../../utils/publish-release.js"

const output = commandOutput<
  Outcome<{
    slug: string
    result: {
      ok: true
      kind: "template" | "block"
      alreadyPublished: boolean
      version: string
      digest: string
      createdAt?: string
      id?: string
    }
  }>
>({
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
        command: "template publish",
        code: "publish_failed",
        message: messageOf(e),
      }),
    text: (e) =>
      diagnostic(
        e instanceof CliError ? formatError(e) : "Error: " + messageOf(e)
      ),
  },
})

export const templatePublishCommand = command({
  name: "publish",
  output,
  handler: async (
    _context: Invocation,
    options: { slug: string; destination: string }
  ) => {
    const release = await publishManagedRelease({
      kind: "template",
      slug: options.slug,
      destination: options.destination,
    })
    return success({
      slug: options.slug,
      result: { ok: true, kind: "template" as const, ...release },
    })
  },
})
  .description("Publish this local template as an immutable managed release")
  .requiredOption("--slug <slug>", "template registry slug")
  .requiredOption(
    "--destination <destination>",
    "deessejs or an organization slug"
  )
