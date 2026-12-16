import { orpc } from "@/lib/orpc"
import { OrganizationProjectsClient } from "@/app/(protected)/(workspace)/[organization_slug]/projects/client"

export default async function Page({
  params,
}: {
  params: Promise<{ organization_slug: string }>
}) {
  const { organization_slug } = await params
  const projects = await orpc.githubApp.projects
    .list({ slug: organization_slug })
    .then((result) => result.projects)
    .catch(() => null)

  return <OrganizationProjectsClient initialProjects={projects} />
}
