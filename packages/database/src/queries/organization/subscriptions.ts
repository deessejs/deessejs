import { and, eq, inArray } from "drizzle-orm"

import { db } from "../../client.js"

import { member, organization, organizationProSeat, subscription } from "../../schema/index.js"

export type OrganizationSubscriptionRow = {
  plan: string
  status: string
  billingInterval: string | null
  endedAt: Date | null
  cancelAtPeriodEnd: boolean | null
  periodEnd: Date | null
  seats: number | null
}

export async function listOrganizationSubscriptions(
  organizationIds: string[]
): Promise<Array<OrganizationSubscriptionRow & { referenceId: string }>> {
  return db
    .select({
      referenceId: subscription.referenceId,
      plan: subscription.plan,
      status: subscription.status,
      billingInterval: subscription.billingInterval,
      endedAt: subscription.endedAt,
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
      periodEnd: subscription.periodEnd,
      seats: subscription.seats,
    })
    .from(subscription)
    .where(inArray(subscription.referenceId, organizationIds))
}

export async function listOrganizationProSeatMemberIds(
  organizationId: string
): Promise<Array<{ memberId: string }>> {
  return db
    .select({ memberId: organizationProSeat.memberId })
    .from(organizationProSeat)
    .where(eq(organizationProSeat.organizationId, organizationId))
}

export type OrganizationProSeatTransaction = {
  lockOrganization: () => Promise<void>
  findMember: () => Promise<{ id: string } | undefined>
  listSubscriptions: () => Promise<OrganizationSubscriptionRow[]>
  listSeats: () => Promise<Array<{ id: string; memberId: string }>>
  insertSeat: (id: string) => Promise<void>
  deleteSeat: () => Promise<void>
}

export async function withOrganizationProSeatTransaction<T>(
  organizationId: string,
  memberId: string,
  callback: (transaction: OrganizationProSeatTransaction) => Promise<T>
): Promise<T> {
  return db.transaction(async (tx) => callback({
    lockOrganization: async () => {
      await tx
        .select({ id: organization.id })
        .from(organization)
        .where(eq(organization.id, organizationId))
        .for("update")
    },
    findMember: async () => {
      const [row] = await tx
        .select({ id: member.id })
        .from(member)
        .where(and(eq(member.organizationId, organizationId), eq(member.id, memberId)))
        .limit(1)
      return row
    },
    listSubscriptions: async () => tx
      .select({
        plan: subscription.plan,
        status: subscription.status,
        billingInterval: subscription.billingInterval,
        endedAt: subscription.endedAt,
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
        periodEnd: subscription.periodEnd,
        seats: subscription.seats,
      })
      .from(subscription)
      .where(eq(subscription.referenceId, organizationId)),
    listSeats: async () => tx
      .select({
        id: organizationProSeat.id,
        memberId: organizationProSeat.memberId,
      })
      .from(organizationProSeat)
      .where(eq(organizationProSeat.organizationId, organizationId)),
    insertSeat: async (id) => {
      await tx.insert(organizationProSeat).values({ id, organizationId, memberId })
    },
    deleteSeat: async () => {
      await tx
        .delete(organizationProSeat)
        .where(and(
          eq(organizationProSeat.organizationId, organizationId),
          eq(organizationProSeat.memberId, memberId)
        ))
    },
  }))
}
