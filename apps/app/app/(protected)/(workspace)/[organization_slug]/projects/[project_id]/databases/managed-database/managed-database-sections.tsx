import Link from "next/link"
import type { ManagedDatabaseSection } from "@/components/organizations/projects/managed-database-detail-types"
import { ConnectionSection } from "@/app/(protected)/(workspace)/[organization_slug]/projects/[project_id]/databases/managed-database/managed-database-connection-section"
import { DataSection } from "@/app/(protected)/(workspace)/[organization_slug]/projects/[project_id]/databases/managed-database/managed-database-data-section"

export function ManagedDatabaseSections({
  projectId,
  databaseId,
  basePath,
  section,
  ready,
}: {
  projectId: string
  databaseId: string
  basePath: string
  section: ManagedDatabaseSection
  ready: boolean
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
        <ConnectionSection projectId={projectId} databaseId={databaseId} ready />
      ) : null}
      {ready && (section === "overview" || section === "data") ? (
        <DataSection projectId={projectId} databaseId={databaseId} ready />
      ) : null}
    </>
  )
}
