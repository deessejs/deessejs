"use client"

import { usePathname } from "next/navigation"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarRail,
} from "@workspace/ui/components/sidebar"

import { NavUser } from "@/components/sidebars/nav-user"
import {
  ProjectSidebarHeader,
  ProjectSidebarSettingsGroup,
  ProjectSidebarWorkspaceGroup,
} from "@/components/sidebars/project-sidebar-layout"
import { organizationProjectQueryOptions } from "@/lib/github-projects-query"
import { useQuery } from "@tanstack/react-query"
import { workspaceProjectSettingsPath } from "@/lib/workspace-paths"

export function ProjectSettingsSidebar({
  organizationSlug,
  projectId,
}: {
  organizationSlug: string
  projectId: string
}) {
  const pathname = usePathname()
  const project = useQuery(
    organizationProjectQueryOptions(organizationSlug, projectId)
  )
  const settingsHref = workspaceProjectSettingsPath(organizationSlug, projectId)
  const isGeneralActive =
    pathname === settingsHref || pathname.startsWith(`${settingsHref}/`)

  return (
    <Sidebar collapsible="icon">
      <ProjectSidebarHeader organizationSlug={organizationSlug} />
      <SidebarContent className="bg-background">
        <ProjectSidebarWorkspaceGroup
          organizationSlug={organizationSlug}
          projectId={projectId}
          projectName={project.data?.project.name ?? "Project"}
        />
        <ProjectSidebarSettingsGroup
          href={settingsHref}
          isGeneralActive={isGeneralActive}
        />
      </SidebarContent>
      <SidebarFooter className="border-t bg-background">
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
