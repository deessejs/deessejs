import { findOrganizationForMember as queryOrganizationForMember, findOrganizationForMemberById as queryOrganizationForMemberById, findOrganizationsForMember as queryOrganizationsForMember } from "@workspace/database/queries/organization/membership"

/** The organization, as the caller sees it. */
export type OrganizationForMember = {
  id: string
  slug: string
  name: string
  logo: string | null
  /** The caller's role in it. A comma-separated string, as Better Auth stores it. */
  role: string
}

/**
 * Finds the organization the caller is a member of, by slug.
 *
 * Returns null when the slug does not exist and when the caller is not
 * a member of it. The two are deliberately indistinguishable: a caller
 * who cannot see an organization must not be able to learn whether it
 * exists.
 *
 * This is a direct read of the membership row rather than a call to
 * Better Auth's `/organization/get-full-organization`. That endpoint
 * clears the session's active organization when the caller is not a
 * member of the organization being named, so using it as a check for an
 * arbitrary slug would take away a selection the caller still has
 * every right to.
 *
 * The predicate is the plugin's own (`adapter.mjs`, `checkMembership`):
 * a `member` row exists for this user and this organization. There is
 * no second notion of membership to diverge from.
 */
export async function findOrganizationForMember(
  userId: string,
  slug: string
): Promise<OrganizationForMember | null> {
  return queryOrganizationForMember(userId, slug)
}

/** The same, for an organization the session already points at. */
export async function findOrganizationForMemberById(
  userId: string,
  organizationId: string
): Promise<OrganizationForMember | null> {
  return queryOrganizationForMemberById(userId, organizationId)
}

/** Lists current memberships for one user, including each current role. */
export async function findOrganizationsForMember(
  userId: string
): Promise<OrganizationForMember[]> {
  return queryOrganizationsForMember(userId)
}
