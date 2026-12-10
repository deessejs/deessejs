import {
  findOrganizationForMember,
  findOrganizationsForMember,
} from "./membership.js"

export {
  findOrganizationForMember,
  findOrganizationForMemberById,
  findOrganizationsForMember,
  type OrganizationForMember,
} from "./membership.js"
export {
  OrganizationProvisioningError,
  provisionOrganization,
  type ProvisioningFailureCode,
} from "./provisioning.js"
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
} from "./persistence.js"
export { hasOrganizationProEntitlement, subscriptionGrantsPro } from "./entitlement.js"
export { listOrganizationsWithPlansForMember } from "./plan-use-cases.js"

export const organizationCapabilities = Object.freeze({
  findForMember: ({ userId, slug }: { userId: string; slug: string }) =>
    findOrganizationForMember(userId, slug),
  listForMember: ({ userId }: { userId: string }) =>
    findOrganizationsForMember(userId),
})
