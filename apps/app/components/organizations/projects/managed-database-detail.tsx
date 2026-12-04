"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "@/lib/client"
import {
  managedDatabaseListQueryOptions,
  managedDatabaseQueryOptions,
} from "@/lib/managed-database-query"
import { Button } from "@workspace/ui/components/button"
import { useOptionalProject } from "@/hooks/workspace/use-project"

import { type ManagedDatabaseDetailItem, type ManagedDatabaseSection } from "./managed-database-detail-types.js"
import { ManagedDatabaseHeader } from "./managed-database-header.js"
import { DeletionStatusNotice } from "./managed-database-status-notice.js"
import { ManagedDatabaseSections } from "./managed-database-sections.js"
import { ManagedDatabaseHeader } from "./managed-database-header.js"
import { DeletionStatusNotice } from "./managed-database-status-notice.js"
import { ManagedDatabaseSections } from "./managed-database-sections.js"


export function ManagedDatabaseDetail({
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
  const projectId = useOptionalProject()?.projectId ?? projectIdFallback
  if (!projectId) {
    throw new Error("ManagedDatabaseDetail needs a project context or projectId")
  }
  const databaseOptions = managedDatabaseQueryOptions(projectId, databaseId)
  const listOptions = managedDatabaseListQueryOptions(projectId)
  const database = useQuery(databaseOptions)

  if (database.isLoading) return <p role="status">Loading database…</p>
  if (database.isError || !database.data) {
    return (
      <p role="alert" className="text-destructive">
        Database could not be loaded.
      </p>
    )
  }

  const item = database.data.database
  return (
    <ManagedDatabaseDetailContent
      item={item}
      projectId={projectId}
      databaseId={databaseId}
      basePath={basePath}
      section={section}
      databaseQueryKey={databaseOptions.queryKey}
      databaseListQueryKey={listOptions.queryKey}
    />
  )
}

function ManagedDatabaseDetailContent({
  item,
  projectId,
  databaseId,
  basePath,
  section,
  databaseQueryKey,
  databaseListQueryKey,
}: {
  item: ManagedDatabaseDetailItem
  projectId: string
  databaseId: string
  basePath: string
  section: ManagedDatabaseSection
  databaseQueryKey: readonly unknown[]
  databaseListQueryKey: readonly unknown[]
}) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <ManagedDatabaseHeader
        item={item}
        projectId={projectId}
        databaseId={databaseId}
        databaseQueryKey={databaseQueryKey}
        databaseListQueryKey={databaseListQueryKey}
      />
      <DeletionStatusNotice
        status={item.status}
        operationType={item.latestOperationType}
        operationErrorCode={item.latestOperationErrorCode}
        recoveryExpiresAt={item.recoveryExpiresAt}
      />
      <ManagedDatabaseSections
        projectId={projectId}
        databaseId={databaseId}
        basePath={basePath}
        section={section}
        ready={item.status === "ready"}
      />
    </div>
  )
}
