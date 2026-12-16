import {
  findOrganizationForMember,
  findOrganizationForMemberById,
  findOrganizationsForMember,
} from "@/organization/membership.js"
import {
  listOrganizationProSeatMemberIds,
  listPendingInvitationsForEmail,
  listPendingOrganizationInvitations,
  setOrganizationProSeatAssignment,
} from "@/organization/persistence.js"
import { hasOrganizationProEntitlement } from "@/organization/entitlement.js"
import { listOrganizationsWithPlansForMember } from "@/organization/plan-use-cases.js"
import { provisionOrganization } from "@/organization/provisioning.js"

export {
  findOrganizationForMember,
  findOrganizationForMemberById,
  findOrganizationsForMember,
  type OrganizationForMember,
} from "@/organization/membership.js"
export {
  OrganizationProvisioningError,
  provisionOrganization,
  type ProvisioningFailureCode,
} from "@/organization/provisioning.js"
export {
  listOrganizationProSeatMemberIds,
  listOrganizationSubscriptions,
  listPendingInvitationsForEmail,
  listPendingOrganizationInvitations,
  OrganizationProSeatAssignmentError,
  setOrganizationProSeatAssignment,
  type OrganizationSubscription,
  type PendingAccountInvitation,
  type PendingOrganizationInvitation,
} from "@/organization/persistence.js"
export { hasOrganizationProEntitlement, subscriptionGrantsPro } from "@/organization/entitlement.js"
export { listOrganizationsWithPlansForMember } from "@/organization/plan-use-cases.js"

export const organizationCapabilities = Object.freeze({
  findForMember: ({ userId, slug }: { userId: string; slug: string }) =>
    findOrganizationForMember(userId, slug),
  listForMember: ({ userId }: { userId: string }) =>
    findOrganizationsForMember(userId),
  findOrganizationForMemberById: ({ userId, organizationId }: { userId: string; organizationId: string }) =>
    findOrganizationForMemberById(userId, organizationId),
  listOrganizationsWithPlansForMember: ({ userId }: { userId: string }) =>
    listOrganizationsWithPlansForMember(userId),
  hasOrganizationProEntitlement: ({ userId, organizationId }: { userId: string; organizationId: string }) =>
    hasOrganizationProEntitlement(userId, organizationId),
  listOrganizationProSeatMemberIds: (organizationId: string) =>
    listOrganizationProSeatMemberIds(organizationId),
  listPendingInvitationsForEmail: (email: string) =>
    listPendingInvitationsForEmail(email),
  listPendingOrganizationInvitations: (organizationId: string) =>
    listPendingOrganizationInvitations(organizationId),
  provisionOrganization,
  setOrganizationProSeatAssignment,
})
