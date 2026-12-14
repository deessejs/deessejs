import { ProjectGeneralSettings } from "@/app/(protected)/(workspace)/[organization_slug]/projects/[project_id]/settings/project-general-settings"
import { readWorkspaceProject } from "@/lib/workspace-project"

export default async function Page({
  params,
}: {
  params: Promise<{ organization_slug: string; project_id: string }>
}) {
  const { organization_slug, project_id } = await params
  const { project } = await readWorkspaceProject(organization_slug, project_id)

  return (
    <ProjectGeneralSettings
      repositoryFullName={project.repositoryFullName}
      configurationPath={project.configurationPath}
    />
  )
}
