import { notFound } from "next/navigation"
import { ORPCError } from "@orpc/client"
import { ManagedDatabaseDetail } from "@/app/(protected)/(workspace)/[organization_slug]/projects/[project_id]/databases/managed-database/managed-database-detail"
import { orpc } from "@/lib/orpc"
import { workspaceProjectDatabasesPath } from "@/lib/workspace-paths"

export default async function Page({
  params,
}: {
  params: Promise<{
    organization_slug: string
    project_id: string
    database_id: string
  }>
}) {
  const { organization_slug, project_id, database_id } = await params
  try {
    await orpc.managedDatabases.get({
      projectId: project_id,
      databaseId: database_id,
    })
  } catch (error) {
    if (error instanceof ORPCError && error.code === "DATABASE_NOT_FOUND")
      notFound()
    throw error
  }
  const basePath = `${workspaceProjectDatabasesPath(organization_slug, project_id)}/${database_id}`
  return (
    <ManagedDatabaseDetail
      databaseId={database_id}
      basePath={basePath}
      section="connection"
    />
  )
}
