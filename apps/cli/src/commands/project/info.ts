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
import { formatProjectInfo, projectRejection } from "@/commands/project/shared.js"

type ProjectResponse = Awaited<
  ReturnType<ORPCClient["githubApp"]["projects"]["get"]>
>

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
  authRequired: true,
  handler: async (
    context: Invocation,
    projectId: string,
    options: { organization: string }
  ) => {
    return success(
      await context.orpc.githubApp.projects.get({
        slug: options.organization,
        projectId,
      })
    )
  },
})
  .description("Show details for a project in an organization")
  .argument("<project-id>", "project ID")
  .requiredOption("--organization <slug>", "organization slug")
