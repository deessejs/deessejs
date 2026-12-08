import { and, asc, eq, exists } from "drizzle-orm"

import { db } from "../../client.js"

import { member, organization, organizationProvisioning, organizationProSeat, subscription } from "../../schema/index.js"

export type OrganizationProEntitlementFacts = {
  membershipId: string
  subscriptions: Array<{
    plan: string
    status: string
    billingInterval: string | null
    endedAt: Date | null
    cancelAtPeriodEnd: boolean | null
    periodEnd: Date | null
    seats: number | null
  }>
  assignedMemberIds: string[]
}

export async function findOrganizationProEntitlementFacts(input: {
  userId: string
  organizationId: string
}): Promise<OrganizationProEntitlementFacts | null> {
  const [membership] = await db.select({ id: member.id }).from(member).where(and(
    eq(member.userId, input.userId),
    eq(member.organizationId, input.organizationId)
  )).limit(1)
  if (!membership) return null
  const subscriptions = await db.select({
    plan: subscription.plan,
    status: subscription.status,
    billingInterval: subscription.billingInterval,
    endedAt: subscription.endedAt,
    cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
    periodEnd: subscription.periodEnd,
    seats: subscription.seats,
  }).from(subscription).where(eq(subscription.referenceId, input.organizationId))
  const assigned = await db.select({ memberId: organizationProSeat.memberId }).from(organizationProSeat)
    .where(eq(organizationProSeat.organizationId, input.organizationId))
    .orderBy(asc(organizationProSeat.createdAt), asc(organizationProSeat.id))
  return { membershipId: membership.id, subscriptions, assignedMemberIds: assigned.map((seat) => seat.memberId) }
}

export async function findOrganizationBySlug(slug: string): Promise<{
  id: string
  name: string
  slug: string
  createdAt: Date
} | null> {
  const rows = await db
    .select({
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      createdAt: organization.createdAt,
    })
    .from(organization)
    .where(eq(organization.slug, slug))
    .limit(1)
  return rows[0] ?? null
}

export async function deleteOrganizationIfProvisioningPending(
  organizationId: string,
  operationId: string
): Promise<void> {
  await db.delete(organization).where(
    and(
      eq(organization.id, organizationId),
      exists(
        db
          .select({ id: organizationProvisioning.id })
          .from(organizationProvisioning)
          .where(
            and(
              eq(organizationProvisioning.id, operationId),
              eq(organizationProvisioning.status, "pending")
            )
          )
      )
    )
  )
}

export async function deleteOrganizationById(
  organizationId: string
): Promise<void> {
  await db.delete(organization).where(eq(organization.id, organizationId))
}
