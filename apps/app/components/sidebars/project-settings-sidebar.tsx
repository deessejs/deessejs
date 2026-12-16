"use client"

import type { ReactNode } from "react"
import { usePathname } from "next/navigation"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarRail,
} from "@workspace/ui/components/sidebar"

import {
  ProjectSidebarHeader,
  ProjectSidebarSettingsGroup,
  ProjectSidebarWorkspaceGroup,
} from "@/components/sidebars/project-sidebar-layout"
import { workspaceProjectSettingsPath } from "@/lib/workspace-paths"

export function ProjectSettingsSidebar({
  organizationSlug,
  projectId,
  projectName,
  account,
}: {
  organizationSlug: string
  projectId: string
  projectName: string
  account: ReactNode
}) {
  const pathname = usePathname()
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
          projectName={projectName}
        />
        <ProjectSidebarSettingsGroup
          href={settingsHref}
          isGeneralActive={isGeneralActive}
        />
      </SidebarContent>
      <SidebarFooter className="border-t bg-background">
        {account}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
