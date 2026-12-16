import { subscriptionGrantsPro } from "@/organization/entitlement.js"
import { findOrganizationsForMember } from "@/organization/membership.js"
import { listOrganizationSubscriptions } from "@/organization/persistence.js"

export async function listOrganizationsWithPlansForMember(userId: string): Promise<Array<{
  id: string
  slug: string
  name: string
  plan: "free" | "pro"
}>> {
  const organizations = await findOrganizationsForMember(userId)
  if (organizations.length === 0) return []

  const subscriptions = await listOrganizationSubscriptions(organizations.map((organization) => organization.id))
  const proOrganizationIds = new Set(
    subscriptions
      .filter((subscription) => subscriptionGrantsPro(subscription))
      .map((subscription) => subscription.referenceId)
  )

  return organizations.map((organization) => ({
    id: organization.id,
    slug: organization.slug,
    name: organization.name,
    plan: proOrganizationIds.has(organization.id) ? "pro" : "free",
  }))
}
