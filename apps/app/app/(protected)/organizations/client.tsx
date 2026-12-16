"use client"

import { useMyOrganizationsWithPlans } from "@/hooks/organizations/use-my-organizations-with-plans"
import {
  createOrganization,
  selectOrganization,
} from "@/lib/organization-calls"
import { OrganizationsSelection } from "@/components/organizations/selection/organizations-selection"

/**
 * Membership data is loaded by the browser query and is scoped to the
 * signed-in caller. The route owns the query and passes its result and
 * callbacks into the visual selection component.
 */
export function OrganizationsClient() {
  const organizations = useMyOrganizationsWithPlans()

  return (
    <OrganizationsSelection
      organizations={organizations}
      onChoose={(organizationId) => selectOrganization(organizationId)}
      onCreate={createOrganization}
    />
  )
}
