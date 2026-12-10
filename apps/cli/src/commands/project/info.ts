import { command } from "@/lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type Invocation,
  type Outcome,
} from "@/output/lifecycle.js"
import { formatProjectInfo, projectClient, projectRejection } from "@/commands/project/shared.js"

type ProjectResponse = Awaited<ReturnType<ReturnType<typeof projectClient>["githubApp"]["projects"]["get"]>>

const output = commandOutput<Outcome<ProjectResponse>>({
  rejection: projectRejection,
  start: "Fetching project details...",
  success: {
    json,
    text: ({ project }) => text(formatProjectInfo(project)),
  },
})

export const projectInfoCommand = command({
  name: "info",
  output,
  handler: async (
    _context: Invocation,
    projectId: string,
    options: { organization: string }
  ) => {
    const client = projectClient()
    return success(await client.githubApp.projects.get({
      slug: options.organization,
      projectId,
    }))
  },
})
  .description("Show details for a project in an organization")
  .argument("<project-id>", "project ID")
  .requiredOption("--organization <slug>", "organization slug")
