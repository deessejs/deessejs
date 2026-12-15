"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { client } from "@/lib/client"
import { useOrganization } from "@/hooks/workspace/use-organization"
import { useProject } from "@/hooks/workspace/use-project"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import {
  organizationProjectQueryKey,
  organizationProjectsQueryKey,
} from "@/lib/github-projects-query"
import {
  ProjectHostingCard,
  type ProjectHostingView,
} from "@/components/organizations/projects/project-hosting-card"

export function ProjectHostingSection(props: ProjectHostingView) {
  const queryClient = useQueryClient()
  const { slug: organizationSlug, role } = useOrganization()
  const { projectId, refresh } = useProject()
  // Success and failure both re-read the server state, so a retryable
  // failure shows the persisted intent and a reconciliation shows its notice.
  const refreshHosting = async () => {
    await queryClient.invalidateQueries({
      queryKey: organizationProjectQueryKey(organizationSlug, projectId),
    })
    await queryClient.invalidateQueries({
      queryKey: organizationProjectsQueryKey(organizationSlug),
    })
    refresh()
  }
  const enableHosting = useMutation({
    mutationFn: () =>
      client.rpc.githubApp.projects.enableHosting({
        slug: organizationSlug,
        projectId,
      }),
    onSuccess: async () => {
      toast.success("Hosting is enabled")
      await refreshHosting()
    },
    onError: refreshHosting,
  })

  return (
    <ProjectHostingCard
      {...props}
      canManage={hasManagingRole(role)}
      pending={enableHosting.isPending}
      errorMessage={
        enableHosting.error instanceof Error
          ? enableHosting.error.message
          : null
      }
      onEnable={() => enableHosting.mutate()}
    />
  )
}
