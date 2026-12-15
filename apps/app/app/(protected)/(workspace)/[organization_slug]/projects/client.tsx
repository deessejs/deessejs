"use client"

import { useQuery } from "@tanstack/react-query"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import { useOrganization } from "@/hooks/workspace/use-organization"
import { organizationProjectsQueryOptions } from "@/lib/github-projects-query"
import { OrganizationProjectsScreen } from "@/components/organizations/projects/organization-projects-screen.tsx"
import type { OrganizationProject } from "@/components/organizations/projects/organization-project-types"

export function OrganizationProjectsClient({
  initialProjects,
}: {
  initialProjects: OrganizationProject[] | null
}) {
  const { slug, name, role } = useOrganization()
  const query = useQuery({
    ...organizationProjectsQueryOptions(slug),
    initialData: { projects: initialProjects ?? [] },
    initialDataUpdatedAt: 0,
  })

  return (
    <OrganizationProjectsScreen
      projects={query.data.projects}
      initialLoad={initialProjects === null}
      organizationSlug={slug}
      organizationName={name}
      canManage={hasManagingRole(role)}
      isPending={query.isPending}
      isFetching={query.isFetching}
      isError={query.isError}
    />
  )
}
