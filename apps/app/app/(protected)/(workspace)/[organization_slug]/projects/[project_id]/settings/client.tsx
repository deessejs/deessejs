"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import { client } from "@/lib/client"
import { useOrganization } from "@/hooks/workspace/use-organization"
import { useProject } from "@/hooks/workspace/use-project"
import {
  organizationProjectQueryKey,
  organizationProjectsQueryKey,
} from "@/lib/github-projects-query"
import {
  ProjectGeneralSettings,
  repositoryProjectName,
} from "@/components/organizations/projects/settings/project-general-settings"
import {
  ProjectHostingCard,
  type ProjectHostingView,
} from "@/components/organizations/projects/project-hosting-card"

export function ProjectGeneralSettingsClient({
  repositoryFullName,
  configurationPath,
}: {
  repositoryFullName: string
  configurationPath: string
}) {
  const queryClient = useQueryClient()
  const { slug: organizationSlug, role } = useOrganization()
  const { projectId, name, update, refresh } = useProject()
  const defaultName = repositoryProjectName(repositoryFullName)

  async function saveDisplayName(displayName: string) {
    const result = await client.rpc.githubApp.projects.updateDisplayName({
      slug: organizationSlug,
      projectId,
      displayName: displayName === defaultName ? null : displayName,
    })
    update(result.displayName ?? defaultName)
    await queryClient.invalidateQueries({
      queryKey: organizationProjectQueryKey(organizationSlug, projectId),
    })
    await queryClient.invalidateQueries({
      queryKey: organizationProjectsQueryKey(organizationSlug),
    })
    refresh()
  }

  return (
    <ProjectGeneralSettings
      name={name}
      projectId={projectId}
      canManage={hasManagingRole(role)}
      repositoryFullName={repositoryFullName}
      configurationPath={configurationPath}
      onSave={saveDisplayName}
    />
  )
}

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
