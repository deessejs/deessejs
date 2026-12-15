import { ProjectGeneralSettings } from "@/components/organizations/projects/project-general-settings"
import { readWorkspaceProject } from "@/lib/workspace-project"
import { ProjectHostingSection } from "./project-hosting-section"

export default async function Page({
  params,
}: {
  params: Promise<{ organization_slug: string; project_id: string }>
}) {
  const { organization_slug, project_id } = await params
  const { project } = await readWorkspaceProject(organization_slug, project_id)

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <ProjectGeneralSettings
        repositoryFullName={project.repositoryFullName}
        configurationPath={project.configurationPath}
      />
      <ProjectHostingSection
        hosting={project.hosting}
        hostingConfigured={project.hostingConfigured}
        eligible={project.status === "valid"}
      />
    </div>
  )
}
