import { findOrganizationMemberRole } from "@workspace/database/queries/organization/membership"
import { hasManagingRole } from "@/auth/organization/roles.js"

export type StripeBillingAction =
  | "upgrade-subscription"
  | "list-subscription"
  | "cancel-subscription"
  | "restore-subscription"
  | "billing-portal"

const MUTATING_BILLING_ACTIONS = new Set([
  "upgrade-subscription",
  "cancel-subscription",
  "restore-subscription",
  "billing-portal",
])

/** Raw billing records and mutations are restricted to owners and admins. */
export function canAccessOrganizationBilling(
  role: string,
  action: string
): boolean {
  if (action !== "list-subscription" && !MUTATING_BILLING_ACTIONS.has(action))
    return false

  return hasManagingRole(role)
}

/** Resolves membership using both identities passed by Better Auth. */
export async function authorizeOrganizationBilling(
  userId: string,
  referenceId: string,
  action: StripeBillingAction
): Promise<boolean> {
  const role = await findOrganizationMemberRole(userId, referenceId)

  return role
    ? canAccessOrganizationBilling(role, action)
    : false
}
