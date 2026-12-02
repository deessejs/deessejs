import { command } from "../../lib/command.js"
import type { ExecuteTemplateReleases } from "./template.types.js"
import { formatRelease } from "./releases.format.js"
import {
  commandOutput,
  json,
  text,
  success,
  type OutcomeOf,
  messageOf,
  diagnostic,
} from "../../output/lifecycle.js"
import { createAuthenticatedORPCClient, orpc } from "../../api/client.js"
import { readAuth } from "../../lib/auth/store/store.js"

const output = commandOutput<OutcomeOf<ExecuteTemplateReleases>>({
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

export const releasesCommand = command({
  name: "releases",
  output,
  handler: async (
    _: unknown,
    slug: string | undefined,
    options: { organization?: string }
  ) => {
    const auth = options.organization ? readAuth() : undefined
    if (options.organization && !auth)
      throw new Error(
        "Sign in with deessejs auth login to list organization releases."
      )
    const client = auth ? createAuthenticatedORPCClient(auth.access_token) : orpc
    const input = options.organization
      ? { organizationSlug: options.organization }
      : {}
    const { releases } = await client.managedReleases.list(input)
    const filtered = slug
      ? releases.filter((release) => release.slug === slug)
      : releases
    return success({ releases: filtered })
  },
})
  .description("List ready managed template and block releases")
  .argument("[slug]", "filter to one template or block slug")
  .option("--organization <slug>", "list releases owned by an organization")
