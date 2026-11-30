import { getActiveOrganizationId } from "../api/organizations.js"
import { templateInvalid } from "../errors/index.js"

export async function ensurePaidPlatformTemplateAccess(input: {
  slug: string
  requiresManaged: boolean | undefined
  organizationSlug?: string | undefined
  accessToken?: string | undefined
}): Promise<void> {
  if (!input.requiresManaged || input.organizationSlug) return
  if (!input.accessToken)
    throw templateInvalid(
      input.slug,
      "sign in and select an active organization with an assigned Pro seat to initialize this paid template"
    )
  const activeOrganizationId = await getActiveOrganizationId(input.accessToken)
  if (!activeOrganizationId)
    throw templateInvalid(
      input.slug,
      "select an active organization with an assigned Pro seat, then try again"
    )
}
