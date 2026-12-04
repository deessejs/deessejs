"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import {
  ArrowLeftIcon,
  HomeIcon,
  DatabaseIcon,
  SettingsIcon,
} from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@workspace/ui/components/sidebar"

import { NavUser } from "@/components/sidebars/nav-user"
import { organizationProjectQueryOptions } from "@/lib/github-projects-query"
import {
  workspaceProjectHomePath,
  workspaceProjectDatabasesPath,
  workspaceProjectSettingsPath,
  workspaceProjectsPath,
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
      <SidebarHeader className="h-14 justify-center border-b bg-background px-2 py-1">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" tooltip="All projects">
              <Link
                href={workspaceProjectsPath(organizationSlug)}
                onClick={() => setOpenMobile(false)}
              >
                <ArrowLeftIcon className="size-4" aria-hidden />
                <span>All projects</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="bg-background">
        <SidebarGroup>
          <SidebarGroupLabel className="truncate">
            {project.data?.project.name ?? "Project"}
          </SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={isHomeActive} tooltip="Home">
                <Link
                  href={homeHref}
                  aria-current={isHomeActive ? "page" : undefined}
                  onClick={() => setOpenMobile(false)}
                >
                  <HomeIcon className="size-4" aria-hidden />
                  <span>Home</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={
                  pathname === settingsHref ||
                  pathname.startsWith(`${settingsHref}/`)
                }
                tooltip="Settings"
              >
                <Link href={settingsHref} onClick={() => setOpenMobile(false)}>
                  <SettingsIcon className="size-4" aria-hidden />
                  <span>Settings</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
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
      </SidebarContent>
      <SidebarFooter className="border-t bg-background">
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
