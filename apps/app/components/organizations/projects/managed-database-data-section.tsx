import { ManagedDatabaseViewer } from "./managed-database-viewer.js"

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
