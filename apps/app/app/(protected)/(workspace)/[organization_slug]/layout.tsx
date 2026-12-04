import type { ReactNode } from "react"
import { notFound } from "next/navigation"
import { ORPCError } from "@orpc/client"

import { readWorkspaceOrganization } from "@/lib/workspace-organization"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { Suspense } from "react"
import { cookies } from "next/headers"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@workspace/ui/components/sidebar"
import { SIDEBAR_COOKIE_NAME } from "@workspace/ui/lib/sidebar"
import { AppHeader } from "@/components/headers/app-header"
import { WorkspaceCreateMenu } from "@/components/headers/workspace-create-menu"
import { WorkspaceSidebar } from "@/components/sidebars/workspace-sidebar"
import { PageSkeleton } from "@/components/loading/page-skeleton"
import { OrganizationProvider } from "@/components/providers/organization-provider"
import { organizationContextKey } from "@/lib/dashboard-context-keys"

/**
 * Resolves the organization the page belongs to.
 *
 * The layout does not authorize: the API procedure does, and it
 * refuses a caller who does not belong to the organization they
 * named. The layout's only decision is what to render when the API
 * refuses, and a caller who is not a member gets the not-found page
 * rather than a leak of the organization's existence.
 */
export default async function OrganizationLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ organization_slug: string }>
}) {
  const { organization_slug } = await params

  let organization
  try {
    organization = await readWorkspaceOrganization(organization_slug)
  } catch (error) {
    // Only the refusal becomes a not-found. A database outage or a
    // network failure is not the caller's problem with the URL, and
    // turning it into a 404 would hide it from the operator and from
    // the caller.
    if (
      error instanceof ORPCError &&
      error.code === "ORGANIZATION_ACCESS_DENIED"
    ) {
      notFound()
    }
    throw error
  }

  const cookieStore = await cookies()
  const defaultOpen = cookieStore.get(SIDEBAR_COOKIE_NAME)?.value !== "false"

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <WorkspaceSidebar />
      <SidebarInset>
        <AppHeader
          leading={<SidebarTrigger />}
          user={false}
          trailing={
            <WorkspaceCreateMenu
              organizationSlug={organization_slug}
              canManage={hasManagingRole(organization.role)}
            />
          }
        />
        <div className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <OrganizationProvider
            key={organizationContextKey(organization)}
            organization={{
              id: organization.id,
              slug: organization.slug,
              name: organization.name,
              role: organization.role,
            }}
          >
            <Suspense
              fallback={<PageSkeleton label="Loading workspace page" variant="cards" />}
            >
              {children}
            </Suspense>
          </OrganizationProvider>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
