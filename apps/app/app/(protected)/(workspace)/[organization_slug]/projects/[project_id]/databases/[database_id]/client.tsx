"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "@/lib/client"
import {
  managedDatabaseListQueryOptions,
  managedDatabaseQueryOptions,
} from "@/lib/managed-database-query"
import { useOptionalProject } from "@/hooks/workspace/use-project"
import { useManagedDatabaseViewer } from "@/hooks/projects/use-managed-database-viewer"
import type { ManagedDatabaseSection } from "@/components/organizations/projects/managed-database-detail-types"
import type { ConnectionUris } from "@/components/organizations/projects/managed-database/managed-database-connection-section"
import { ManagedDatabaseDetail } from "@/components/organizations/projects/managed-database/managed-database-detail"

export function ManagedDatabaseDetailClient({
  projectId: projectIdFallback,
  databaseId,
  basePath,
  section = "overview",
}: {
  projectId?: string
  databaseId: string
  basePath: string
  section?: ManagedDatabaseSection
}) {
  const resolvedProjectId = useOptionalProject()?.projectId ?? projectIdFallback
  if (!resolvedProjectId) {
    throw new Error(
      "ManagedDatabaseDetail needs a project context or projectId"
    )
  }
  const projectId: string = resolvedProjectId
  const queryClient = useQueryClient()
  const databaseOptions = managedDatabaseQueryOptions(projectId, databaseId)
  const listOptions = managedDatabaseListQueryOptions(projectId)
  const database = useQuery(databaseOptions)
  const item = database.data?.database
  const dataVisible =
    item?.status === "ready" && (section === "overview" || section === "data")
  const dataView = useManagedDatabaseViewer({
    projectId,
    databaseId,
    ready: dataVisible,
  })

  async function invalidateDatabase() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: databaseOptions.queryKey }),
      queryClient.invalidateQueries({ queryKey: listOptions.queryKey }),
    ])
  }

  async function deleteDatabase(idempotencyKey: string) {
    try {
      await client.rpc.managedDatabases.delete({
        projectId,
        databaseId,
        idempotencyKey,
      })
    } catch (error) {
      await queryClient.invalidateQueries({
        queryKey: databaseOptions.queryKey,
      })
      throw error
    }
    await invalidateDatabase()
  }

  async function restoreDatabase(idempotencyKey: string) {
    try {
      await client.rpc.managedDatabases.restore({
        projectId,
        databaseId,
        idempotencyKey,
      })
    } finally {
      await invalidateDatabase()
    }
  }

  async function revealConnection(): Promise<ConnectionUris> {
    const result = await client.rpc.managedDatabases.revealConnection({
      projectId,
      databaseId,
    })
    return {
      runtime: result.runtime.uri,
      migration: result.migration?.uri ?? "",
    }
  }

  return (
    <ManagedDatabaseDetail
      loading={database.isLoading}
      failed={database.isError}
      item={item}
      basePath={basePath}
      section={section}
      onDelete={deleteDatabase}
      onRestore={restoreDatabase}
      onRevealConnection={revealConnection}
      dataView={dataView}
    />
  )
}
