"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowLeftIcon, HomeIcon, SettingsIcon } from "lucide-react"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@workspace/ui/components/sidebar"

import {
  workspaceProjectHomePath,
  workspaceProjectsPath,
} from "@/lib/workspace-paths"

export function ProjectSidebarHeader({
  organizationSlug,
}: {
  organizationSlug: string
}) {
  const { setOpenMobile } = useSidebar()

  return (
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
  )
}

export function ProjectSidebarWorkspaceGroup({
  organizationSlug,
  projectId,
  projectName,
  isHomeActive = false,
  children,
}: {
  organizationSlug: string
  projectId: string
  projectName: string
  isHomeActive?: boolean
  children?: ReactNode
}) {
  const { setOpenMobile } = useSidebar()
  const homeHref = workspaceProjectHomePath(organizationSlug, projectId)

  return (
    <SidebarGroup>
      <SidebarGroupLabel className="truncate">{projectName}</SidebarGroupLabel>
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
        {children}
      </SidebarMenu>
    </SidebarGroup>
  )
}

export function ProjectSidebarSettingsGroup({
  href,
  isGeneralActive = false,
}: {
  href: string
  isGeneralActive?: boolean
}) {
  const { setOpenMobile } = useSidebar()

  return (
    <SidebarGroup className="mt-auto">
      <SidebarGroupLabel>Settings</SidebarGroupLabel>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild
            isActive={isGeneralActive}
            tooltip="General"
          >
            <Link
              href={href}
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
  )
}
