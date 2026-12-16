import { readWorkspaceProject } from "@/lib/workspace-project"
import { ProjectGeneralSettingsClient } from "@/app/(protected)/(workspace)/[organization_slug]/projects/[project_id]/settings/client"

export default async function Page({
  params,
}: {
  params: Promise<{ organization_slug: string; project_id: string }>
}) {
  const { organization_slug, project_id } = await params
  const { project } = await readWorkspaceProject(organization_slug, project_id)

  return (
    <ProjectGeneralSettingsClient
      repositoryFullName={project.repositoryFullName}
      configurationPath={project.configurationPath}
    />
  )
}
