import { cache } from "react"
import { notFound } from "next/navigation"
import { ORPCError } from "@orpc/client"

import { orpc } from "@/lib/orpc"

/**
 * Resolves the project named by the organization-scoped route.
 * The layout and server pages share this request-scoped read.
 */
export const readWorkspaceProject = cache(
  async (organizationSlug: string, projectId: string) => {
    try {
      return await orpc.githubApp.projects.get({
        slug: organizationSlug,
        projectId,
      })
    } catch (error) {
      if (error instanceof ORPCError && error.code === "PROJECT_NOT_FOUND") {
        notFound()
      }
      throw error
    }
  },
)
