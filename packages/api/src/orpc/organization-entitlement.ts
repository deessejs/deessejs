import { hasOrganizationProEntitlement } from "@workspace/core/auth/organization/entitlement"
import type { BaseContext } from "./base-context.js"

/** Checks the active session in the API boundary before querying entitlement. */
export async function callerHasActiveOrganizationPro(
  context: BaseContext
): Promise<boolean> {
  const userId = context.user?.id
  const organizationId = context.session?.activeOrganizationId
  if (!userId || !organizationId) return false
  return hasOrganizationProEntitlement(userId, organizationId)
}
