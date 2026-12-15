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

export function ProjectHostingSettings(props: ProjectHostingView) {
  const queryClient = useQueryClient()
  const { slug: organizationSlug, role } = useOrganization()
  const { projectId, refresh } = useProject()
  const enableHosting = useMutation({
    mutationFn: () =>
      client.rpc.githubApp.projects.enableHosting({
        slug: organizationSlug,
        projectId,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: organizationProjectQueryKey(organizationSlug, projectId),
      })
      await queryClient.invalidateQueries({
        queryKey: organizationProjectsQueryKey(organizationSlug),
      })
      toast.success("Hosting is enabled")
      refresh()
    },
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
