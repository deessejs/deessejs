import { randomUUID } from "node:crypto"
import { subscriptionGrantsPro } from "@/organization/entitlement.js"
import { findOrganizationBySlug } from "@workspace/database/queries/organization/provisioning"
import { listOrganizationProSeatMemberIds as queryOrganizationProSeatMemberIds, listOrganizationSubscriptions as queryOrganizationSubscriptions, withOrganizationProSeatTransaction } from "@workspace/database/queries/organization/subscriptions"
import { listPendingInvitationsForEmail as queryPendingInvitationsForEmail, listPendingOrganizationInvitations as queryPendingOrganizationInvitations } from "@workspace/database/queries/organization/invitations"

export type OrganizationSubscription = {
  plan: string
  status: string
  billingInterval: string | null
  endedAt: Date | null
  cancelAtPeriodEnd: boolean | null
  periodEnd: Date | null
  seats: number | null
}

export type PendingOrganizationInvitation = {
  id: string
  email: string
  status: string
  createdAt: Date
  expiresAt: Date
  inviterName: string
}

export type PendingAccountInvitation = {
  id: string
  organizationName: string
  organizationSlug: string
  role: string | null
  inviterName: string
  expiresAt: Date
}

export async function findOrganizationForProvisioning(slug: string): Promise<{
  id: string
  name: string
  slug: string
  createdAt: Date
} | null> {
  return findOrganizationBySlug(slug)
}

export async function listOrganizationSubscriptions(
  organizationIds: string[]
): Promise<Array<OrganizationSubscription & { referenceId: string }>> {
  return queryOrganizationSubscriptions(organizationIds)
}

export async function listOrganizationProSeatMemberIds(
  organizationId: string
): Promise<string[]> {
  const rows = await queryOrganizationProSeatMemberIds(organizationId)
  return rows.map((row) => row.memberId)
}

export class OrganizationProSeatAssignmentError extends Error {
  constructor(readonly reason: "member_not_found" | "subscription_required" | "capacity_exceeded") {
    super(reason)
    this.name = "OrganizationProSeatAssignmentError"
  }
}

export async function setOrganizationProSeatAssignment(input: {
  organizationId: string
  memberId: string
  assigned: boolean
}): Promise<void> {
  return withOrganizationProSeatTransaction(
    input.organizationId,
    input.memberId,
    async (transaction) => {
      await transaction.lockOrganization()
      const membership = await transaction.findMember()
      if (!membership) throw new OrganizationProSeatAssignmentError("member_not_found")

      const subscriptions = await transaction.listSubscriptions()
      const activeSubscription = subscriptions.find((row) => subscriptionGrantsPro(row))
      if (!activeSubscription) {
        throw new OrganizationProSeatAssignmentError("subscription_required")
      }

      const current = await transaction.listSeats()
      const alreadyAssigned = current.some((seat) => seat.memberId === input.memberId)
      if (input.assigned && !alreadyAssigned) {
        if (current.length >= (activeSubscription.seats ?? 0)) {
          throw new OrganizationProSeatAssignmentError("capacity_exceeded")
        }
        await transaction.insertSeat(randomUUID())
      } else if (!input.assigned && alreadyAssigned) {
        await transaction.deleteSeat()
      }
    }
  )
}

export async function listPendingOrganizationInvitations(
  organizationId: string
): Promise<PendingOrganizationInvitation[]> {
  return queryPendingOrganizationInvitations(organizationId)
}

export async function listPendingInvitationsForEmail(
  email: string
): Promise<PendingAccountInvitation[]> {
  return queryPendingInvitationsForEmail(email)
}
