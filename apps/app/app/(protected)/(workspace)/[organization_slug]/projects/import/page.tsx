import { hasManagingRole } from "@workspace/core/auth/organization/roles"

import { OrganizationProjectImportScreen } from "@/app/(protected)/(workspace)/[organization_slug]/projects/import/organization-project-import-screen"
import { orpc } from "@/lib/orpc"
import { readWorkspaceOrganization } from "@/lib/workspace-organization"

export default async function Page({
  params,
}: {
  params: Promise<{ organization_slug: string }>
}) {
  const { organization_slug } = await params
  const organization = await readWorkspaceOrganization(organization_slug)
  const canManage = hasManagingRole(organization.role)
  const githubStatusResult = canManage
    ? await orpc.githubApp
        .status({ slug: organization_slug })
        .then((status) => ({ status, unavailable: false }))
        .catch(() => ({ status: null, unavailable: true }))
    : { status: null, unavailable: false }

  return (
    <OrganizationProjectImportScreen
      organizationSlug={organization_slug}
      organizationName={organization.name}
      canManage={canManage}
      installation={githubStatusResult.status?.installation ?? null}
      githubAccountLinked={
        githubStatusResult.status?.githubAccountLinked ?? false
      }
      githubStatusUnavailable={githubStatusResult.unavailable}
      hostingConfigured={githubStatusResult.status?.hostingConfigured ?? false}
    />
  )
}
