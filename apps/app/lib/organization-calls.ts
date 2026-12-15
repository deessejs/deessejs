import { ORPCError } from "@orpc/client"
import type { CreateOrganizationResult } from "@/components/organizations/create-organization-dialog"
import type { SwitchOrganizationResult } from "@/components/sidebars/organization-switcher"
import { client } from "@/lib/client"

/** Makes the organization the session's active one, as the caller reads the outcome. */
export async function selectOrganization(
  organizationId: string
): Promise<SwitchOrganizationResult> {
  try {
    const { error: refusal } = await client.auth.organization.setActive({
      organizationId,
    })
    if (refusal) return { ok: false, message: refusal.message }
  } catch {
    // The call never came back: the network is down, or the server
    // answered nothing. The browser cannot tell that apart from a
    // refusal, and neither can the caller.
    return { ok: false }
  }
  return { ok: true }
}

/** Creates an organization through the API, as the caller reads the outcome. */
export async function createOrganization(
  name: string
): Promise<CreateOrganizationResult> {
  try {
    const organization = await client.rpc.organization.create({ name })
    return { ok: true, organization }
  } catch (failure) {
    return {
      ok: false,
      code: failure instanceof ORPCError ? failure.code : null,
    }
  }
}
