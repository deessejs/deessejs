"use client"

import type { ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { usePathname } from "next/navigation"
import { useOrganizationSwitcherState } from "@/hooks/organizations/use-organization-switcher-state"
import { AppSidebar } from "@/components/sidebars/app-sidebar"
import { OrganizationSettingsSidebar } from "@/components/sidebars/organization-settings-sidebar"
import { OrganizationSwitcher } from "@/components/sidebars/organization-switcher"
import { ProjectSidebar } from "@/components/sidebars/project-sidebar"
import { ProjectSettingsSidebar } from "@/components/sidebars/project-settings-sidebar"
import { organizationProjectQueryOptions } from "@/lib/github-projects-query"
import {
  organizationSlugFromPathname,
  workspaceProjectFromPathname,
  workspaceProjectSettingsFromPathname,
  workspaceSettingsPath,
} from "@/lib/workspace-paths"

export function WorkspaceSidebarClient({ account }: { account: ReactNode }) {
  const pathname = usePathname()
  const project = workspaceProjectFromPathname(pathname)
  const projectSettings = workspaceProjectSettingsFromPathname(pathname)
  const slug = organizationSlugFromPathname(pathname)
  const settingsPath = slug ? workspaceSettingsPath(slug) : null
  const isOrganizationSettings =
    settingsPath !== null &&
    (pathname === settingsPath || pathname.startsWith(`${settingsPath}/`))
  const organizationSlug =
    projectSettings?.organizationSlug ?? project?.organizationSlug ?? ""
  const projectId = projectSettings?.projectId ?? project?.projectId ?? ""
  const projectQuery = useQuery({
    ...organizationProjectQueryOptions(organizationSlug, projectId),
    enabled: Boolean(project || projectSettings),
  })
  const switcherProps = useOrganizationSwitcherState({
    activeOrganization: false,
    preserveSettingsPath: isOrganizationSettings,
  })
  const organizationSwitcher = <OrganizationSwitcher {...switcherProps} />
  const projectName = projectQuery.data?.project.name ?? "Project"

  if (projectSettings) {
    return (
      <ProjectSettingsSidebar
        organizationSlug={projectSettings.organizationSlug}
        projectId={projectSettings.projectId}
        projectName={projectName}
        account={account}
      />
    )
  }
  if (project) {
    return (
      <ProjectSidebar
        organizationSlug={project.organizationSlug}
        projectId={project.projectId}
        projectName={projectName}
        account={account}
      />
    )
  }
  if (isOrganizationSettings) {
    return (
      <OrganizationSettingsSidebar
        account={account}
        organizationSwitcher={
          <OrganizationSwitcher {...switcherProps} preserveSettingsPath />
        }
      />
    )
  }
  return (
    <AppSidebar account={account} organizationSwitcher={organizationSwitcher} />
  )
}
