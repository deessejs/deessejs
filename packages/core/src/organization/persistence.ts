import { randomUUID } from "node:crypto"
import { subscriptionGrantsPro } from "./entitlement.js"
import { findOrganizationBySlug } from "@workspace/database/queries/organization/provisioning"
import { listOrganizationProSeatMemberIds as queryOrganizationProSeatMemberIds, listOrganizationSubscriptions as queryOrganizationSubscriptions, withOrganizationProSeatTransaction } from "@workspace/database/queries/organization/subscriptions"
import { listPendingInvitationsForEmail as queryPendingInvitationsForEmail, listPendingOrganizationInvitations as queryPendingOrganizationInvitations } from "@workspace/database/queries/organization/invitations"
import {
  createFailureDescriptor,
  OrganizationMemberNotFoundError,
  OrganizationProSeatCapacityExceededError,
  OrganizationProSeatRequiredError,
} from "../errors/index.js"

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

function organizationSeatFailure(reason: "member_not_found" | "subscription_required" | "capacity_exceeded") {
  const failure = createFailureDescriptor({
    id: `organization.${reason}`,
    category: reason === "member_not_found" ? "not-found" : "precondition",
    safeMessage: reason === "subscription_required"
      ? "An active Pro subscription is required to assign seats."
      : reason === "capacity_exceeded"
        ? "All purchased Pro seats are assigned. Add seat capacity in billing first."
        : "",
  })
  const fields = { failure, domain: "domain" as const, family: "organization" as const }
  if (reason === "member_not_found") return OrganizationMemberNotFoundError({ ...fields, code: "ORGANIZATION_MEMBER_NOT_FOUND" })
  if (reason === "subscription_required") return OrganizationProSeatRequiredError({ ...fields, code: "ORGANIZATION_PRO_SEAT_REQUIRED" })
  return OrganizationProSeatCapacityExceededError({ ...fields, code: "ORGANIZATION_PRO_SEAT_CAPACITY_EXCEEDED" })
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
      if (!membership) throw organizationSeatFailure("member_not_found")

      const subscriptions = await transaction.listSubscriptions()
      const activeSubscription = subscriptions.find((row) => subscriptionGrantsPro(row))
      if (!activeSubscription) {
        throw organizationSeatFailure("subscription_required")
      }

      const current = await transaction.listSeats()
      const alreadyAssigned = current.some((seat) => seat.memberId === input.memberId)
      if (input.assigned && !alreadyAssigned) {
        if (current.length >= (activeSubscription.seats ?? 0)) {
          throw organizationSeatFailure("capacity_exceeded")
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
