import { notFound } from "next/navigation"
import { ORPCError } from "@orpc/client"
import { ManagedDatabaseDetail } from "@/components/organizations/projects/managed-database-detail"
import { ManagedDatabaseViewerPage } from "@/components/organizations/projects/managed-database-viewer"
import { orpc } from "@/lib/orpc"
import { workspaceProjectDatabasesPath } from "@/lib/workspace-paths"

export default async function ManagedDatabaseDataPage({
  params,
}: {
  params: Promise<{
    organization_slug: string
    project_id: string
    database_id: string
  }>
}) {
  const { organization_slug, project_id, database_id } = await params
  let database
  try {
    database = await orpc.managedDatabases.get({
      projectId: project_id,
      databaseId: database_id,
    })
  } catch (error) {
    if (error instanceof ORPCError && error.code === "DATABASE_NOT_FOUND")
      notFound()
    throw error
  }
  const basePath = `${workspaceProjectDatabasesPath(organization_slug, project_id)}/${database_id}`
  if (database.database.status !== "ready") {
    return (
      <ManagedDatabaseDetail
        projectId={project_id}
        databaseId={database_id}
        basePath={basePath}
        section="data"
      />
    )
  }
  return (
    <ManagedDatabaseViewerPage
      projectId={project_id}
      databaseId={database_id}
      basePath={basePath}
      database={database.database}
    />
  )
}
