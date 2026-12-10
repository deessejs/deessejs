import { command } from "@/lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type Invocation,
  type Outcome,
} from "@/output/lifecycle.js"
import type { ORPCClient } from "@/api/client.js"
import { projectRejection, formatProjectList } from "@/commands/project/shared.js"

type ProjectList = Awaited<
  ReturnType<ORPCClient["githubApp"]["projects"]["list"]>
>

const output = commandOutput<Outcome<ProjectList>>({
  rejection: projectRejection,
  start: "Fetching organization projects...",
  success: {
    json,
    text: ({ projects }) => text(formatProjectList(projects)),
  },
})

export const projectListCommand = command({
  name: "list",
  output,
  authRequired: true,
  handler: async (context: Invocation, options: { organization: string }) => {
    return success(
      await context.orpc.githubApp.projects.list({ slug: options.organization })
    )
  },
})
  .description("List projects imported into an organization")
  .requiredOption("--organization <slug>", "organization slug")
