import { ManagedDatabaseViewer } from "@/components/organizations/projects/managed-database-viewer"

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
