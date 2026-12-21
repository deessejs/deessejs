"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { usePathname } from "next/navigation"
import { BracesIcon, DatabaseIcon } from "lucide-react"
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

import {
  ProjectSidebarHeader,
  ProjectSidebarSettingsGroup,
  ProjectSidebarWorkspaceGroup,
} from "@/components/sidebars/project-sidebar-layout"
import {
  workspaceProjectHomePath,
  workspaceProjectDatabasesPath,
  workspaceProjectSettingsPath,
  workspaceProjectEnvironmentVariablesPath,
} from "@/lib/workspace-paths"

export function ProjectSidebar({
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
  const { setOpenMobile } = useSidebar()
  const homeHref = workspaceProjectHomePath(organizationSlug, projectId)
  const databasesHref = workspaceProjectDatabasesPath(
    organizationSlug,
    projectId
  )
  const settingsHref = workspaceProjectSettingsPath(organizationSlug, projectId)
  const environmentVariablesHref = workspaceProjectEnvironmentVariablesPath(
    organizationSlug,
    projectId
  )
  const isHomeActive =
    pathname === homeHref || pathname.startsWith(`${homeHref}/`)

  return (
    <Sidebar collapsible="icon">
      <ProjectSidebarHeader organizationSlug={organizationSlug} />
      <SidebarContent className="bg-background">
        <ProjectSidebarWorkspaceGroup
          organizationSlug={organizationSlug}
          projectId={projectId}
          projectName={projectName}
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
        <SidebarGroup>
          <SidebarGroupLabel>Deployment</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === environmentVariablesHref}
                tooltip="Environment variables"
              >
                <Link
                  href={environmentVariablesHref}
                  aria-current={
                    pathname === environmentVariablesHref ? "page" : undefined
                  }
                  onClick={() => setOpenMobile(false)}
                >
                  <BracesIcon className="size-4" aria-hidden />
                  <span>Environment variables</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        <ProjectSidebarSettingsGroup href={settingsHref} />
      </SidebarContent>
      <SidebarFooter className="border-t bg-background">
        {account}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
