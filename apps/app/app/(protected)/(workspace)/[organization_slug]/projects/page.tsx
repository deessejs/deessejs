
import { OrganizationProjectsPage } from "@/components/organizations/projects/organization-projects-page"
import { orpc } from "@/lib/orpc"

export default async function OrganizationProjectsRoute({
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
    <OrganizationProjectsPage
      projects={projects}
    />
  )
}
