"use client"

import { useQueryClient } from "@tanstack/react-query"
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
} from "@/components/organizations/projects/settings/project-general-settings.tsx"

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
