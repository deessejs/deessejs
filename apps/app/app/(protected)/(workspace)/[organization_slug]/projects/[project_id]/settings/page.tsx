import { ORPCError } from "@orpc/client"
import { notFound } from "next/navigation"
import { hasManagingRole } from "@workspace/auth/organization/roles"

import { ProjectGeneralSettings } from "@/components/organizations/projects/project-general-settings"
import { orpc } from "@/lib/orpc"
import { readWorkspaceOrganization } from "@/lib/workspace-organization"

export default async function ProjectSettingsPage({
  params,
}: {
  params: Promise<{ organization_slug: string; project_id: string }>
}) {
  const { organization_slug, project_id } = await params
  const [organization, result] = await Promise.all([
    readWorkspaceOrganization(organization_slug),
    orpc.githubApp.projects
      .get({ slug: organization_slug, projectId: project_id })
      .catch((error: unknown) => {
        if (error instanceof ORPCError && error.code === "PROJECT_NOT_FOUND") {
          notFound()
        }
        throw error
      }),
  ])

  return (
    <ProjectGeneralSettings
      organizationSlug={organization_slug}
      projectId={project_id}
      project={result.project}
      canManage={hasManagingRole(organization.role)}
    />
  )
}
