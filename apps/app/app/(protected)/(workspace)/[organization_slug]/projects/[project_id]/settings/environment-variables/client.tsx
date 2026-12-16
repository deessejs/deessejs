"use client"

import { useState } from "react"
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import type { VercelProjectEnvironmentScopeV1 } from "@workspace/contracts/v1"
import { ProjectEnvironmentVariables } from "@/components/organizations/projects/project-environment-variables"
import { client } from "@/lib/client"
import { useOrganization } from "@/hooks/workspace/use-organization"
import { useProject } from "@/hooks/workspace/use-project"

const environmentVariablesQueryOptions = (
  organizationSlug: string,
  projectId: string,
  scope: VercelProjectEnvironmentScopeV1
) =>
  queryOptions({
    queryKey: [
      "managed-vercel-environment-variables",
      organizationSlug,
      projectId,
      scope,
    ],
    queryFn: () =>
      client.rpc.githubApp.projects.environmentVariables.list({
        slug: organizationSlug,
        projectId,
        scope,
      }),
  })

export function ProjectEnvironmentVariablesSection({
  ready,
}: {
  ready: boolean
}) {
  const queryClient = useQueryClient()
  const { slug: organizationSlug, role } = useOrganization()
  const { projectId } = useProject()
  const [scope, setScope] = useState<VercelProjectEnvironmentScopeV1>("preview")
  const options = environmentVariablesQueryOptions(
    organizationSlug,
    projectId,
    scope
  )
  const variables = useQuery({ ...options, enabled: ready })
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: options.queryKey })
  }
  const mutation = useMutation({
    mutationFn: async (
      operation:
        | {
            kind: "create"
            key: string
            value: string
            type: "secret" | "config"
          }
        | { kind: "replace"; id: string; value: string }
        | { kind: "delete"; id: string }
    ) => {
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
      return client.rpc.githubApp.projects.environmentVariables.delete({
        ...request,
        id: operation.id,
      })
    },
    onSuccess: async () => {
      toast.success("Environment variable updated")
      await refresh()
    },
  })

  if (!ready) return null
  const safeError =
    variables.error instanceof Error
      ? variables.error.message
      : "Environment variables could not be loaded. Try again."

  return (
    <ProjectEnvironmentVariables
      scope={scope}
      variables={variables.data ?? []}
      canManage={hasManagingRole(role)}
      pending={mutation.isPending}
      loading={variables.isPending}
      error={
        mutation.error instanceof Error
          ? mutation.error.message
          : variables.isError
            ? safeError
            : null
      }
      onScopeChange={setScope}
      onCreate={async (input) => {
        await mutation.mutateAsync({ kind: "create", ...input })
      }}
      onReplace={async (input) => {
        await mutation.mutateAsync({ kind: "replace", ...input })
      }}
      onDelete={async (id) => {
        await mutation.mutateAsync({ kind: "delete", id })
      }}
    />
  )
}
