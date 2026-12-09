import { and, asc, eq, exists, inArray, lt } from "drizzle-orm"

import { db } from "../../client.js"

import {
  isOrganizationProvisioningStatus,
  member,
  organization,
  organizationProvisioning,
  organizationProSeat,
  ORGANIZATION_PROVISIONING_STATUS,
  subscription,
  type OrganizationProvisioningRow,
  type OrganizationProvisioningStatus,
} from "../../schema/index.js"

export { ORGANIZATION_PROVISIONING_STATUS }
export type { OrganizationProvisioningRow, OrganizationProvisioningStatus }

export function isProvisioningStatus(value: string): value is OrganizationProvisioningStatus {
  return isOrganizationProvisioningStatus(value)
}

export async function findProvisioningOperationById(id: string): Promise<OrganizationProvisioningRow | null> {
  const rows = await db.select().from(organizationProvisioning)
    .where(eq(organizationProvisioning.id, id)).limit(1)
  return rows[0] ?? null
}

export async function findInFlightProvisioningOperation(userId: string): Promise<OrganizationProvisioningRow | null> {
  const rows = await db.select().from(organizationProvisioning).where(and(
    eq(organizationProvisioning.userId, userId),
    inArray(organizationProvisioning.status, [ORGANIZATION_PROVISIONING_STATUS.pending, ORGANIZATION_PROVISIONING_STATUS.superseded]),
  )).limit(1)
  return rows[0] ?? null
}

export async function findPendingProvisioningOperation(input: {
  id: string
  userId: string
  slug: string
}): Promise<OrganizationProvisioningRow | null> {
  const rows = await db.select().from(organizationProvisioning).where(and(
    eq(organizationProvisioning.id, input.id),
    eq(organizationProvisioning.userId, input.userId),
    eq(organizationProvisioning.status, ORGANIZATION_PROVISIONING_STATUS.pending),
    eq(organizationProvisioning.slug, input.slug),
  )).limit(1)
  return rows[0] ?? null
}

export async function createProvisioningOperation(input: {
  id: string
  userId: string
  name: string
  slug: string
}): Promise<OrganizationProvisioningRow | null> {
  const rows = await db.insert(organizationProvisioning).values({
    ...input,
    status: ORGANIZATION_PROVISIONING_STATUS.pending,
    createdAt: new Date(),
    updatedAt: new Date(),
  }).returning()
  return rows[0] ?? null
}

export async function touchProvisioningOperation(id: string, slug: string): Promise<void> {
  await db.update(organizationProvisioning).set({ slug, updatedAt: new Date() }).where(and(
    eq(organizationProvisioning.id, id),
    eq(organizationProvisioning.status, ORGANIZATION_PROVISIONING_STATUS.pending),
  ))
}

export async function fenceStaleProvisioningOperation(id: string, staleBefore: Date): Promise<boolean> {
  const rows = await db.update(organizationProvisioning).set({
    status: ORGANIZATION_PROVISIONING_STATUS.superseded,
    updatedAt: new Date(),
  }).where(and(
    eq(organizationProvisioning.id, id),
    eq(organizationProvisioning.status, ORGANIZATION_PROVISIONING_STATUS.pending),
    lt(organizationProvisioning.updatedAt, staleBefore),
  )).returning({ id: organizationProvisioning.id })
  return rows.length > 0
}

export async function claimStaleProvisioningRecovery(id: string, staleBefore: Date): Promise<boolean> {
  const rows = await db.update(organizationProvisioning).set({ updatedAt: new Date() }).where(and(
    eq(organizationProvisioning.id, id),
    eq(organizationProvisioning.status, ORGANIZATION_PROVISIONING_STATUS.superseded),
    lt(organizationProvisioning.updatedAt, staleBefore),
  )).returning({ id: organizationProvisioning.id })
  return rows.length > 0
}

export async function releaseProvisioningRecovery(id: string, heartbeat: Date): Promise<boolean> {
  const rows = await db.update(organizationProvisioning).set({ updatedAt: heartbeat }).where(and(
    eq(organizationProvisioning.id, id),
    eq(organizationProvisioning.status, ORGANIZATION_PROVISIONING_STATUS.superseded),
  )).returning({ id: organizationProvisioning.id })
  return rows.length > 0
}

export async function transitionProvisioningOperation(
  id: string,
  from: OrganizationProvisioningStatus,
  to: OrganizationProvisioningStatus,
): Promise<boolean> {
  const rows = await db.update(organizationProvisioning).set({ status: to, updatedAt: new Date() }).where(and(
    eq(organizationProvisioning.id, id),
    eq(organizationProvisioning.status, from),
  )).returning({ id: organizationProvisioning.id })
  return rows.length > 0
}

export async function findOrganizationProvisioningMetadata(organizationId: string): Promise<string | null> {
  const rows = await db.select({ metadata: organization.metadata }).from(organization)
    .where(eq(organization.id, organizationId)).limit(1)
  return rows[0]?.metadata ?? null
}

export async function findOrganizationProvisioningMembership(
  organizationId: string,
  userId: string,
): Promise<{ role: string } | null> {
  const rows = await db.select({ role: member.role }).from(member).where(and(
    eq(member.organizationId, organizationId),
    eq(member.userId, userId),
  )).limit(1)
  return rows[0] ?? null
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
