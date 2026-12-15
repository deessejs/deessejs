"use client"

import { useManagedDatabaseViewer } from "@/hooks/projects/use-managed-database-viewer"
import type { ManagedDatabasePageItem } from "@/components/organizations/projects/managed-database-viewer-types"
import { ManagedDatabaseViewerScreen } from "@/components/organizations/projects/managed-database/managed-database-viewer.tsx"

export function ManagedDatabaseDataClient({
  projectId,
  databaseId,
  basePath,
  database,
}: {
  projectId: string
  databaseId: string
  basePath: string
  database: ManagedDatabasePageItem
}) {
  const view = useManagedDatabaseViewer({
    projectId,
    databaseId,
    ready: database.status === "ready",
  })
  return (
    <ManagedDatabaseViewerScreen
      basePath={basePath}
      database={database}
      view={view}
    />
  )
}
