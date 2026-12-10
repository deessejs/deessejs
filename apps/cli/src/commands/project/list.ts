import { command } from "@/lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type Invocation,
  type Outcome,
} from "@/output/lifecycle.js"
import { projectClient, projectRejection, formatProjectList } from "@/commands/project/shared.js"

type ProjectList = Awaited<ReturnType<ReturnType<typeof projectClient>["githubApp"]["projects"]["list"]>>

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
  handler: async (_context: Invocation, options: { organization: string }) => {
    const client = projectClient()
    return success(await client.githubApp.projects.list({ slug: options.organization }))
  },
})
  .description("List projects imported into an organization")
  .requiredOption("--organization <slug>", "organization slug")
