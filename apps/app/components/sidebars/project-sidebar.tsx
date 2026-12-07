"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { DatabaseIcon } from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@workspace/ui/components/sidebar"

import { NavUser } from "@/components/sidebars/nav-user"
import {
  ProjectSidebarHeader,
  ProjectSidebarSettingsGroup,
  ProjectSidebarWorkspaceGroup,
} from "@/components/sidebars/project-sidebar-layout"
import { organizationProjectQueryOptions } from "@/lib/github-projects-query"
import {
  workspaceProjectHomePath,
  workspaceProjectDatabasesPath,
  workspaceProjectSettingsPath,
} from "@/lib/workspace-paths"

export function ProjectSidebar({
  organizationSlug,
  projectId,
}: {
  organizationSlug: string
  projectId: string
}) {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  const project = useQuery(
    organizationProjectQueryOptions(organizationSlug, projectId)
  )
  const homeHref = workspaceProjectHomePath(organizationSlug, projectId)
  const databasesHref = workspaceProjectDatabasesPath(
    organizationSlug,
    projectId
  )
  const settingsHref = workspaceProjectSettingsPath(organizationSlug, projectId)
  const isHomeActive =
    pathname === homeHref || pathname.startsWith(`${homeHref}/`)

  return (
    <Sidebar collapsible="icon">
      <ProjectSidebarHeader organizationSlug={organizationSlug} />
      <SidebarContent className="bg-background">
        <ProjectSidebarWorkspaceGroup
          organizationSlug={organizationSlug}
          projectId={projectId}
          projectName={project.data?.project.name ?? "Project"}
          isHomeActive={isHomeActive}
        />
        <SidebarGroup>
          <SidebarGroupLabel>Storage</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname.startsWith(databasesHref)}
                tooltip="Databases"
              >
                <Link href={databasesHref} onClick={() => setOpenMobile(false)}>
                  <DatabaseIcon className="size-4" aria-hidden />
                  <span>Databases</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        <ProjectSidebarSettingsGroup href={settingsHref} />
      </SidebarContent>
      <SidebarFooter className="border-t bg-background">
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
