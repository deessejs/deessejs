"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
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
import { ProjectEnvironmentVariables } from "@/components/organizations/projects/project-environment-variables"
import type { VercelEnvironmentScope } from "@workspace/core/client"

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

export function ProjectEnvironmentVariablesSection({
  vercelProjectId,
}: {
  vercelProjectId: string | null
}) {
  const queryClient = useQueryClient()
  const { slug: organizationSlug, role } = useOrganization()
  const { projectId } = useProject()
  const [scope, setScope] = useState<VercelEnvironmentScope>("preview")
  const queryKey = ["managed-vercel-environment-variables", organizationSlug, projectId, scope]
  const variables = useQuery({
    queryKey,
    enabled: vercelProjectId !== null,
    queryFn: () => client.rpc.githubApp.projects.environmentVariables.list({
      slug: organizationSlug,
      projectId,
      scope,
    }),
  })
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey })
  }
  const mutation = useMutation({
    mutationFn: async (operation:
      | { kind: "create"; key: string; value: string; type: "secret" | "config" }
      | { kind: "replace"; id: string; value: string }
      | { kind: "delete"; id: string }) => {
      const request = { slug: organizationSlug, projectId, scope }
      if (operation.kind === "create") {
        return client.rpc.githubApp.projects.environmentVariables.create({
          ...request,
          key: operation.key,
          value: operation.value,
          type: operation.type,
        })
      }
      if (operation.kind === "replace") {
        return client.rpc.githubApp.projects.environmentVariables.replace({
          ...request,
          id: operation.id,
          value: operation.value,
        })
      }
      return client.rpc.githubApp.projects.environmentVariables.delete({ ...request, id: operation.id })
    },
    onSuccess: async () => {
      toast.success("Environment variable updated")
      await refresh()
    },
  })

  if (!vercelProjectId) return null
  const safeError = variables.error instanceof Error
    ? variables.error.message
    : "Environment variables could not be loaded. Try again."

  return (
    <ProjectEnvironmentVariables
      scope={scope}
      variables={variables.data ?? []}
      canManage={hasManagingRole(role)}
      pending={mutation.isPending}
      loading={variables.isPending}
      error={mutation.error instanceof Error ? mutation.error.message : variables.isError ? safeError : null}
      onScopeChange={setScope}
      onCreate={(input) => mutation.mutateAsync({ kind: "create", ...input })}
      onReplace={(input) => mutation.mutateAsync({ kind: "replace", ...input })}
      onDelete={(id) => mutation.mutateAsync({ kind: "delete", id })}
    />
  )
}
