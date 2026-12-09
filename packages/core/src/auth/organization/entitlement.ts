import { findOrganizationProEntitlementFacts } from "@workspace/database/queries/organization/provisioning"

export type OrganizationSubscriptionState = {
  plan: string
  status: string
  billingInterval: string | null
  endedAt: Date | null
  cancelAtPeriodEnd: boolean | null
  periodEnd: Date | null
  seats?: number | null
}

/** Only persisted, recognized Pro states grant access. Unknown values fail closed. */
export function subscriptionGrantsPro(
  value: OrganizationSubscriptionState,
  now = new Date()
): boolean {
  if (value.plan !== "pro") return false
  if (value.billingInterval !== "month") return false
  if ((value.seats ?? 0) < 1) return false
  if (value.endedAt !== null) return false
  if (value.status !== "active" && value.status !== "trialing") return false
  if (value.cancelAtPeriodEnd && (!value.periodEnd || value.periodEnd <= now)) {
    return false
  }
  return true
}

/** Re-check current membership and persisted subscription state on every call. */
export async function hasOrganizationProEntitlement(
  userId: string,
  organizationId: string,
  now = new Date()
): Promise<boolean> {
  const facts = await findOrganizationProEntitlementFacts({ userId, organizationId })
  if (!facts) return false

  const active = facts.subscriptions.find((row) => subscriptionGrantsPro(row, now))
  if (!active) return false
  const seatIndex = facts.assignedMemberIds.indexOf(facts.membershipId)
  return seatIndex >= 0 && seatIndex < (active.seats ?? 0)
}
