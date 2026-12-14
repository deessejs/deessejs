"use client"

import { useMyOrganizationsWithPlans } from "@/hooks/organizations/use-my-organizations-with-plans"
import { OrganizationsSelection } from "@/components/organizations/selection/organizations-selection"
import { createOrganization, selectOrganization } from "@/lib/organization-calls"

export function OrganizationsSelectionContainer() {
  const organizations = useMyOrganizationsWithPlans()
  return (
    <OrganizationsSelection
      organizations={organizations}
      onChoose={(organizationId) => selectOrganization(organizationId)}
      onCreate={createOrganization}
    />
  )
}
