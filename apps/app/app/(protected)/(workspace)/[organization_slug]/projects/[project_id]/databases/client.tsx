"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "@/lib/client"
import { managedDatabaseListQueryOptions } from "@/lib/managed-database-query"
import { useProject } from "@/hooks/workspace/use-project"
import { workspaceProjectDatabasesPath } from "@/lib/workspace-paths"
import { ManagedDatabasesScreen } from "@/components/organizations/projects/managed-databases-screen.tsx"

export function ManagedDatabasesClient() {
  const { projectId, organizationSlug } = useProject()
  const queryClient = useQueryClient()
  const listOptions = managedDatabaseListQueryOptions(projectId)
  const databases = useQuery(listOptions)

  async function createDatabase(input: {
    name: string
    environment: "development" | "staging" | "production"
    idempotencyKey: string
  }) {
    try {
      await client.rpc.managedDatabases.create({ projectId, ...input })
    } finally {
      await queryClient.invalidateQueries({ queryKey: listOptions.queryKey })
    }
  }

  async function retryDatabase(databaseId: string) {
    try {
      await client.rpc.managedDatabases.retry({ projectId, databaseId })
    } finally {
      await queryClient.invalidateQueries({ queryKey: listOptions.queryKey })
    }
  }

  return (
    <ManagedDatabasesScreen
      databasesBasePath={workspaceProjectDatabasesPath(
        organizationSlug,
        projectId
      )}
      databases={databases.data?.databases ?? []}
      loading={databases.isLoading}
      failed={databases.isError}
      onCreate={createDatabase}
      onRetry={retryDatabase}
    />
  )
}
