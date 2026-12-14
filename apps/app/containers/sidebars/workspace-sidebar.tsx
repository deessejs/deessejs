"use client"

import { useQuery } from "@tanstack/react-query"
import { usePathname } from "next/navigation"
import { AccountNavUser } from "@/containers/account/account-nav-user"
import { OrganizationSwitcherContainer } from "@/containers/organizations/organization-switcher"
import { AppSidebar } from "@/components/sidebars/app-sidebar"
import { OrganizationSettingsSidebar } from "@/components/sidebars/organization-settings-sidebar"
import { ProjectSidebar } from "@/components/sidebars/project-sidebar"
import { ProjectSettingsSidebar } from "@/components/sidebars/project-settings-sidebar"
import { organizationProjectQueryOptions } from "@/lib/github-projects-query"
import {
  organizationSlugFromPathname,
  workspaceProjectFromPathname,
  workspaceProjectSettingsFromPathname,
  workspaceSettingsPath,
} from "@/lib/workspace-paths"

/**
 * The rail the workspace shows for the current path. The rail's data is
 * read here, and the rail components render it.
 */
export function WorkspaceSidebarContainer() {
  const pathname = usePathname()
  const slug = organizationSlugFromPathname(pathname)
  const project = workspaceProjectFromPathname(pathname)
  const projectSettings = workspaceProjectSettingsFromPathname(pathname)
  const settingsPath = slug ? workspaceSettingsPath(slug) : null
  const isOrganizationSettings =
    settingsPath !== null &&
    (pathname === settingsPath || pathname.startsWith(`${settingsPath}/`))

  if (projectSettings) {
    return (
      <ProjectSettingsRail
        organizationSlug={projectSettings.organizationSlug}
        projectId={projectSettings.projectId}
      />
    )
  }

  if (project) {
    return (
      <ProjectRail
        organizationSlug={project.organizationSlug}
        projectId={project.projectId}
      />
    )
  }

  return isOrganizationSettings ? (
    <OrganizationSettingsSidebar
      account={<AccountNavUser />}
      organizationSwitcher={<OrganizationSwitcherContainer preserveSettingsPath />}
    />
  ) : (
    <AppSidebar
      account={<AccountNavUser />}
      organizationSwitcher={<OrganizationSwitcherContainer />}
    />
  )
}

function ProjectRail({
  organizationSlug,
  projectId,
}: {
  organizationSlug: string
  projectId: string
}) {
  const project = useQuery(
    organizationProjectQueryOptions(organizationSlug, projectId)
  )
  return (
    <ProjectSidebar
      organizationSlug={organizationSlug}
      projectId={projectId}
      projectName={project.data?.project.name ?? "Project"}
      account={<AccountNavUser />}
    />
  )
}

function ProjectSettingsRail({
  organizationSlug,
  projectId,
}: {
  organizationSlug: string
  projectId: string
}) {
  const project = useQuery(
    organizationProjectQueryOptions(organizationSlug, projectId)
  )
  return (
    <ProjectSettingsSidebar
      organizationSlug={organizationSlug}
      projectId={projectId}
      projectName={project.data?.project.name ?? "Project"}
      account={<AccountNavUser />}
    />
  )
}
