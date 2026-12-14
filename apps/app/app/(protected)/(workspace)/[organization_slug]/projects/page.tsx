
import { OrganizationProjectsScreen } from "@/app/(protected)/(workspace)/[organization_slug]/projects/organization-projects-screen"
import { orpc } from "@/lib/orpc"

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

  return (
    <OrganizationProjectsScreen
      projects={projects}
    />
  )
}
