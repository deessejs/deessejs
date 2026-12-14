import { Badge } from "@workspace/ui/components/badge"
import { ManagedDatabaseDeleteDialog } from "@/app/(protected)/(workspace)/[organization_slug]/projects/[project_id]/databases/managed-database/managed-database-delete-dialog"
import { ManagedDatabaseRestoreDialog } from "@/app/(protected)/(workspace)/[organization_slug]/projects/[project_id]/databases/managed-database/managed-database-restore-dialog"
import type { ManagedDatabaseDetailItem } from "@/components/organizations/projects/managed-database-detail-types"

export function ManagedDatabaseHeader({
  item,
  projectId,
  databaseId,
  databaseQueryKey,
  databaseListQueryKey,
}: {
  item: ManagedDatabaseDetailItem
  projectId: string
  databaseId: string
  databaseQueryKey: readonly unknown[]
  databaseListQueryKey: readonly unknown[]
}) {
  const restoreInProgress =
    item.latestOperationType === "restore" && item.status === "provisioning"
  const restoreNeedsReconciliation =
    item.latestOperationType === "restore" &&
    item.status === "needs_reconciliation"
  const canShowDelete =
    item.canDelete &&
    !["deleted_recoverable", "deleted"].includes(item.status) &&
    !restoreInProgress &&
    !restoreNeedsReconciliation
  const canShowRestore =
    item.canDelete &&
    (item.status === "deleted_recoverable" ||
      restoreNeedsReconciliation ||
      restoreInProgress)

  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="text-sm text-muted-foreground">
          {item.environment} database
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">{item.name}</h1>
        <div className="mt-2 flex items-center gap-2">
          <Badge variant={item.status === "ready" ? "secondary" : "outline"}>
            {item.status.replaceAll("_", " ")}
          </Badge>
          <span className="text-sm text-muted-foreground">{item.regionId}</span>
        </div>
      </div>
      {canShowDelete ? (
        <ManagedDatabaseDeleteDialog
          projectId={projectId}
          databaseId={databaseId}
          name={item.name}
          environment={item.environment}
          status={item.status}
          databaseQueryKey={databaseQueryKey}
          databaseListQueryKey={databaseListQueryKey}
        />
      ) : null}
      {canShowRestore ? (
        <ManagedDatabaseRestoreDialog
          projectId={projectId}
          databaseId={databaseId}
          name={item.name}
          environment={item.environment}
          checkStatus={restoreInProgress}
          databaseQueryKey={databaseQueryKey}
          databaseListQueryKey={databaseListQueryKey}
        />
      ) : null}
    </header>
  )
}
