import { and, asc, desc, eq, exists, inArray, sql } from "drizzle-orm"
import { db } from "../client.js"
import {
  member,
  invitation,
  organization,
  organizationProvisioning,
  organizationProSeat,
  subscription,
  user,
} from "../schema/index.js"

export type OrganizationForMemberRow = {
  id: string
  slug: string
  name: string
  logo: string | null
  role: string
}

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

const membershipSelection = {
  id: organization.id,
  slug: organization.slug,
  name: organization.name,
  logo: organization.logo,
  role: member.role,
}

export async function findOrganizationForMember(
  userId: string,
  slug: string
): Promise<OrganizationForMemberRow | null> {
  const rows = await db
    .select(membershipSelection)
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(and(eq(member.userId, userId), eq(organization.slug, slug)))
    .limit(1)
  return rows[0] ?? null
}

export async function findOrganizationForMemberById(
  userId: string,
  organizationId: string
): Promise<OrganizationForMemberRow | null> {
  const rows = await db
    .select(membershipSelection)
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(
      and(
        eq(member.userId, userId),
        eq(member.organizationId, organizationId)
      )
    )
    .limit(1)
  return rows[0] ?? null
}

export async function findOrganizationsForMember(
  userId: string
): Promise<OrganizationForMemberRow[]> {
  return db
    .select(membershipSelection)
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(eq(member.userId, userId))
    .orderBy(organization.name, organization.id)
}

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

export async function listPendingOrganizationInvitations(organizationId: string) {
  return db
    .select({
      id: invitation.id,
      email: invitation.email,
      status: invitation.status,
      createdAt: invitation.createdAt,
      expiresAt: invitation.expiresAt,
      inviterName: user.name,
    })
    .from(invitation)
    .innerJoin(user, eq(invitation.inviterId, user.id))
    .where(and(eq(invitation.organizationId, organizationId), eq(invitation.status, "pending")))
    .orderBy(desc(invitation.createdAt))
    .limit(100)
}

export async function listPendingInvitationsForEmail(email: string) {
  return db
    .select({
      id: invitation.id,
      organizationName: organization.name,
      organizationSlug: organization.slug,
      role: invitation.role,
      inviterName: user.name,
      expiresAt: invitation.expiresAt,
    })
    .from(invitation)
    .innerJoin(organization, eq(invitation.organizationId, organization.id))
    .innerJoin(user, eq(invitation.inviterId, user.id))
    .where(and(sql`lower(${invitation.email}) = lower(${email})`, eq(invitation.status, "pending")))
    .orderBy(desc(invitation.createdAt))
    .limit(100)
}
