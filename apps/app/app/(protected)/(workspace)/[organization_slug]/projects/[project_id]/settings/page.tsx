import { ProjectGeneralSettings } from "@/components/organizations/projects/project-general-settings"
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
      hosting={{
        hosting: project.hosting,
        hostingConfigured: project.hostingConfigured,
        eligible: project.status === "valid",
      }}
    />
  )
}
