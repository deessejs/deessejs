import type { ReactNode } from "react"

import { ProjectProvider } from "@/components/providers/project-provider"
import { readWorkspaceOrganization } from "@/lib/workspace-organization"
import { readWorkspaceProject } from "@/lib/workspace-project"
import { projectContextKey } from "@/lib/dashboard-context-keys"

export default async function ProjectLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ organization_slug: string; project_id: string }>
}) {
  const { organization_slug, project_id } = await params
  const [organization, { project }] = await Promise.all([
    readWorkspaceOrganization(organization_slug),
    readWorkspaceProject(organization_slug, project_id),
  ])
  const context = {
    organizationId: organization.id,
    organizationSlug: organization.slug,
    projectId: project.id,
    name: project.name,
  }

  return (
    <ProjectProvider
      key={projectContextKey(context)}
      project={context}
    >
      {children}
    </ProjectProvider>
  )
}
