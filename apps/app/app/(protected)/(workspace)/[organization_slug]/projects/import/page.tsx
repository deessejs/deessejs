import { hasManagingRole } from "@workspace/core/auth/organization/roles"

import { OrganizationProjectImportScreen } from "@/components/organizations/projects/import/organization-project-import-screen"
import { orpc } from "@/lib/orpc"
import { workspaceOrganizationSettingsPath } from "@/lib/workspace-paths"
import { readWorkspaceOrganization } from "@/lib/workspace-organization"
import { GitHubRepositoryBrowserClient } from "@/app/(protected)/(workspace)/[organization_slug]/projects/import/client"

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

  const status = githubStatusResult.status
  const installation = status?.installation ?? null
  const showBrowser =
    canManage &&
    !githubStatusResult.unavailable &&
    installation !== null &&
    status?.githubAccountLinked === true
  const browser = showBrowser ? (
    <GitHubRepositoryBrowserClient
      installationAccount={installation.accountLogin}
      settingsPath={workspaceOrganizationSettingsPath(organization_slug)}
      hostingConfigured={status.hostingConfigured ?? false}
    />
  ) : null

  return (
    <OrganizationProjectImportScreen
      organizationSlug={organization_slug}
      organizationName={organization.name}
      canManage={canManage}
      installation={installation}
      githubAccountLinked={status?.githubAccountLinked ?? false}
      githubStatusUnavailable={githubStatusResult.unavailable}
      browser={browser}
    />
  )
}
