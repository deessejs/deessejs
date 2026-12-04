"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowLeftIcon, HomeIcon, SettingsIcon } from "lucide-react"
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
import { useQuery } from "@tanstack/react-query"
import {
  workspaceProjectHomePath,
  workspaceProjectSettingsPath,
  workspaceProjectsPath,
} from "@/lib/workspace-paths"

export function ProjectSettingsSidebar({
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
  const settingsHref = workspaceProjectSettingsPath(organizationSlug, projectId)
  const isGeneralActive =
    pathname === settingsHref || pathname.startsWith(`${settingsHref}/`)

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
              <SidebarMenuButton asChild tooltip="Home">
                <Link href={homeHref} onClick={() => setOpenMobile(false)}>
                  <HomeIcon className="size-4" aria-hidden />
                  <span>Home</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Settings</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={isGeneralActive}
                tooltip="General"
              >
                <Link
                  href={settingsHref}
                  aria-current={isGeneralActive ? "page" : undefined}
                  onClick={() => setOpenMobile(false)}
                >
                  <SettingsIcon className="size-4" aria-hidden />
                  <span>General</span>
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
