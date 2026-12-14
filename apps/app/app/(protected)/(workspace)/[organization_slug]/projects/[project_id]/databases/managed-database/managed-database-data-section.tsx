import { ManagedDatabaseViewer } from "@/app/(protected)/(workspace)/[organization_slug]/projects/[project_id]/databases/managed-database/managed-database-viewer"

export function DataSection({
  projectId,
  databaseId,
  ready,
}: {
  projectId: string
  databaseId: string
  ready: boolean
}) {
  return <ManagedDatabaseViewer projectId={projectId} databaseId={databaseId} ready={ready} />
}
