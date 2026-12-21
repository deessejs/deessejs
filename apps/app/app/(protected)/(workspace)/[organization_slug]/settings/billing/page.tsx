import { readWorkspaceOrganization } from "@/lib/workspace-organization"
import { OrganizationBillingClient } from "@/app/(protected)/(workspace)/[organization_slug]/settings/billing/client"

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ organization_slug: string }>
  searchParams: Promise<{ billing?: string }>
}) {
  const [{ organization_slug }, query] = await Promise.all([
    params,
    searchParams,
  ])
  const organization = await readWorkspaceOrganization(organization_slug)

  return (
    <OrganizationBillingClient
      organization={organization}
      billingReturn={query.billing}
    />
  )
}
