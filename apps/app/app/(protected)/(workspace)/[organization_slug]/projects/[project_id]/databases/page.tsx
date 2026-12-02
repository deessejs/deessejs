import { notFound } from "next/navigation"
import { ORPCError } from "@orpc/client"
import { ManagedDatabasesPage } from "@/components/organizations/projects/managed-databases-page"
import { orpc } from "@/lib/orpc"

export default async function ProjectDatabasesPage({
  params,
}: {
  params: Promise<{ organization_slug: string; project_id: string }>
}) {
  const { organization_slug, project_id } = await params
  try {
    await orpc.githubApp.projects.get({
      slug: organization_slug,
      projectId: project_id,
    })
  } catch (error) {
    if (error instanceof ORPCError && error.code === "PROJECT_NOT_FOUND")
      notFound()
    throw error
  }
  return (
    <ManagedDatabasesPage
      projectId={project_id}
      organizationSlug={organization_slug}
    />
  )
}
