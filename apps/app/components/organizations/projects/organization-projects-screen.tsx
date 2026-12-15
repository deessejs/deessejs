"use client"

import Link from "next/link"
import { PlusIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { CardGridSkeleton } from "@/components/loading/page-skeleton"

import { workspaceProjectImportPath } from "@/lib/workspace-paths"
import {
  EmptyProjects,
  ProjectList,
} from "@/components/organizations/projects/organization-project-list"

export { type OrganizationProject } from "@/components/organizations/projects/organization-project-types"
import type { OrganizationProject } from "@/components/organizations/projects/organization-project-types"

export function OrganizationProjectsScreen({
  projects,
  initialLoad,
  organizationSlug,
  organizationName,
  canManage,
  isPending,
  isFetching,
  isError,
}: {
  projects: OrganizationProject[] | null
  initialLoad: boolean
  organizationSlug: string
  organizationName: string
  canManage: boolean
  isPending: boolean
  isFetching: boolean
  isError: boolean
}) {
  return (
    <div className="flex w-full flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Workspace
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Projects
          </h1>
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
        projects={projects ?? []}
        initialLoad={initialLoad}
        isPending={isPending}
        isFetching={isFetching}
        isError={isError}
        organizationSlug={organizationSlug}
        canManage={canManage}
      />
    </div>
  )
}

function ProjectsQueryState({
  projects,
  initialLoad,
  isPending,
  isFetching,
  isError,
  organizationSlug,
  canManage,
}: {
  projects: OrganizationProject[]
  initialLoad: boolean
  isPending: boolean
  isFetching: boolean
  isError: boolean
  organizationSlug: string
  canManage: boolean
}) {
  if (isPending || (initialLoad && isFetching)) {
    return <CardGridSkeleton label="Loading projects" count={3} />
  }
  if (isError) {
    return (
      <p
        className="rounded-md border border-destructive/30 p-4 text-sm text-destructive"
        role="alert"
      >
        Projects could not be loaded. Refresh this page to try again.
      </p>
    )
  }
  if (projects.length === 0) {
    return (
      <EmptyProjects
        organizationSlug={organizationSlug}
        canManage={canManage}
      />
    )
  }
  return <ProjectList organizationSlug={organizationSlug} projects={projects} />
}
