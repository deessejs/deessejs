"use client"

import Link from "next/link"
import { client } from "@/lib/client"
import { PlusIcon } from "lucide-react"
import { useQuery } from "@tanstack/react-query"

import type { UseQueryResult } from "@tanstack/react-query"

import { Button } from "@workspace/ui/components/button"
import { CardGridSkeleton } from "@/components/loading/page-skeleton"

import { workspaceProjectImportPath } from "@/lib/workspace-paths"
import { EmptyProjects, ProjectList } from "@/components/organizations/projects/organization-project-list"
import { organizationProjectsQueryOptions } from "@/lib/github-projects-query"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import { useOrganization } from "@/hooks/workspace/use-organization"

export { type OrganizationProject } from "@/components/organizations/projects/organization-project-types"
import type { OrganizationProject } from "@/components/organizations/projects/organization-project-types"

type OrganizationProjectsResult = Awaited<
  ReturnType<(typeof client.rpc)["githubApp"]["projects"]["list"]>
>


export function OrganizationProjectsScreen({
  projects,
}: {
  projects: OrganizationProject[] | null
}) {
  const { slug: organizationSlug, name: organizationName, role } = useOrganization()
  const canManage = hasManagingRole(role)
  const projectsQuery = useQuery({
    ...organizationProjectsQueryOptions(organizationSlug),
    initialData: { projects: projects ?? [] },
    initialDataUpdatedAt: 0,
  })

  return (
    <div className="flex w-full flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Workspace</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Projects</h1>
          <p className="text-sm text-muted-foreground">
            Projects imported from GitHub for {organizationName}.
          </p>
        </div>
        {canManage ? (
          <Button asChild>
            <Link href={workspaceProjectImportPath(organizationSlug)}>
              <PlusIcon aria-hidden />
              Import Project
            </Link>
          </Button>
        ) : null}
      </header>

      <ProjectsQueryState
        query={projectsQuery}
        initialLoad={projects === null}
        organizationSlug={organizationSlug}
        canManage={canManage}
      />
    </div>
  )
}

function ProjectsQueryState({
  query,
  initialLoad,
  organizationSlug,
  canManage,
}: {
  query: UseQueryResult<OrganizationProjectsResult, Error>
  initialLoad: boolean
  organizationSlug: string
  canManage: boolean
}) {
  if (query.isPending || (initialLoad && query.isFetching)) {
    return <CardGridSkeleton label="Loading projects" count={3} />
  }
  if (query.isError) {
    return (
      <p
        className="rounded-md border border-destructive/30 p-4 text-sm text-destructive"
        role="alert"
      >
        Projects could not be loaded. Refresh this page to try again.
      </p>
    )
  }
  if (query.data.projects.length === 0) {
    return (
      <EmptyProjects
        organizationSlug={organizationSlug}
        canManage={canManage}
      />
    )
  }
  return (
    <ProjectList
      organizationSlug={organizationSlug}
      projects={query.data.projects}
    />
  )
}
