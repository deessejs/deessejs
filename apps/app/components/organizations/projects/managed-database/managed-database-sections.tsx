import Link from "next/link"
import type { ManagedDatabaseSection } from "@/components/organizations/projects/managed-database-detail-types"
import type { ManagedDatabaseViewerState } from "@/hooks/projects/use-managed-database-viewer"
import {
  ConnectionSection,
  type ConnectionUris,
} from "@/components/organizations/projects/managed-database/managed-database-connection-section.tsx"
import { DataSection } from "@/components/organizations/projects/managed-database/managed-database-data-section.tsx"

export function ManagedDatabaseSections({
  basePath,
  section,
  ready,
  onRevealConnection,
  dataView,
}: {
  basePath: string
  section: ManagedDatabaseSection
  ready: boolean
  onRevealConnection: () => Promise<ConnectionUris>
  dataView: ManagedDatabaseViewerState
}) {
  return (
    <>
      {ready ? (
        <nav aria-label="Database pages" className="flex gap-2">
          <Link
            href={`${basePath}/data`}
            className="rounded-md px-3 py-2 text-sm underline"
          >
            Data
          </Link>
          <Link
            href={`${basePath}/connection`}
            className="rounded-md px-3 py-2 text-sm underline"
          >
            Connection
          </Link>
        </nav>
      ) : null}
      {ready && (section === "overview" || section === "connection") ? (
        <ConnectionSection ready onReveal={onRevealConnection} />
      ) : null}
      {ready && (section === "overview" || section === "data") ? (
        <DataSection view={dataView} />
      ) : null}
    </>
  )
}
