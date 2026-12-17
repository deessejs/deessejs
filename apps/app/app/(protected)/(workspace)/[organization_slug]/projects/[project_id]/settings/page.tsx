import { readWorkspaceProject } from "@/lib/workspace-project"
import {
  ProjectGeneralSettingsClient,
  ProjectHostingSection,
} from "@/app/(protected)/(workspace)/[organization_slug]/projects/[project_id]/settings/client"
import { ProjectEnvironmentVariablesSection } from "@/app/(protected)/(workspace)/[organization_slug]/projects/[project_id]/settings/environment-variables/client"

export default async function Page({
  params,
}: {
  params: Promise<{ organization_slug: string; project_id: string }>
}) {
  const { organization_slug, project_id } = await params
  const { project } = await readWorkspaceProject(organization_slug, project_id)

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <ProjectGeneralSettingsClient
        repositoryFullName={project.repositoryFullName}
        configurationPath={project.configurationPath}
      />
      <ProjectHostingSection
        hosting={project.hosting}
        hostingConfigured={project.hostingConfigured}
        eligible={project.status === "valid"}
      />
      <ProjectEnvironmentVariablesSection
        ready={project.hosting?.state === "ready"}
      />
    </div>
  )
}
