import { findOrganizationProEntitlementFacts } from "@workspace/database/queries/organization/provisioning"

export type OrganizationSubscriptionState = {
  plan: string
  status: string
  billingInterval: string | null
  endedAt: Date | null
  cancelAtPeriodEnd: boolean | null
  periodEnd: Date | null
  seats: number | null
}

/** Evaluate persisted subscription facts without importing auth runtime code. */
export function subscriptionGrantsPro(
  value: OrganizationSubscriptionState,
  now = new Date()
): boolean {
  if (value.plan !== "pro" || value.billingInterval !== "month") return false
  if ((value.seats ?? 0) < 1 || value.endedAt !== null) return false
  if (value.status !== "active" && value.status !== "trialing") return false
  if (value.cancelAtPeriodEnd && (!value.periodEnd || value.periodEnd <= now)) return false
  return true
}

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
