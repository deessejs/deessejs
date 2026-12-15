import { ManagedDatabaseViewer } from "@/components/organizations/projects/managed-database/managed-database-viewer-panel.tsx"
import type { ManagedDatabaseViewerState } from "@/hooks/projects/use-managed-database-viewer"

export function DataSection({ view }: { view: ManagedDatabaseViewerState }) {
  return <ManagedDatabaseViewer view={view} />
}
