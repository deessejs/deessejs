"use client"

import type {
  ManagedDatabaseDetailItem,
  ManagedDatabaseSection,
} from "@/components/organizations/projects/managed-database-detail-types"
import type { ManagedDatabaseViewerState } from "@/hooks/projects/use-managed-database-viewer"
import type { ConnectionUris } from "@/components/organizations/projects/managed-database/managed-database-connection-section.tsx"
import { ManagedDatabaseHeader } from "@/components/organizations/projects/managed-database/managed-database-header.tsx"
import { DeletionStatusNotice } from "@/components/organizations/projects/managed-database-status-notice"
import { ManagedDatabaseSections } from "@/components/organizations/projects/managed-database/managed-database-sections.tsx"

export function ManagedDatabaseDetail({
  loading,
  failed,
  item,
  basePath,
  section,
  onDelete,
  onRestore,
  onRevealConnection,
  dataView,
}: {
  loading: boolean
  failed: boolean
  item: ManagedDatabaseDetailItem | undefined
  basePath: string
  section: ManagedDatabaseSection
  onDelete: (idempotencyKey: string) => Promise<void>
  onRestore: (idempotencyKey: string) => Promise<void>
  onRevealConnection: () => Promise<ConnectionUris>
  dataView: ManagedDatabaseViewerState
}) {
  if (loading) return <p role="status">Loading database…</p>
  if (failed || !item) {
    return (
      <p role="alert" className="text-destructive">
        Database could not be loaded.
      </p>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <ManagedDatabaseHeader
        item={item}
        onDelete={onDelete}
        onRestore={onRestore}
      />
      <DeletionStatusNotice
        status={item.status}
        operationType={item.latestOperationType}
        operationErrorCode={item.latestOperationErrorCode}
        recoveryExpiresAt={item.recoveryExpiresAt}
      />
      <ManagedDatabaseSections
        basePath={basePath}
        section={section}
        ready={item.status === "ready"}
        onRevealConnection={onRevealConnection}
        dataView={dataView}
      />
    </div>
  )
}
