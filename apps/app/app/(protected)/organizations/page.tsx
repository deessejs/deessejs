"use client"

import { useMyOrganizationsWithPlans } from "@/hooks/organizations/use-my-organizations-with-plans"
import {
  createOrganization,
  selectOrganization,
} from "@/lib/organization-calls"
import { OrganizationsSelection } from "@/components/organizations/selection/organizations-selection"

/**
 * The page lists every organization the caller belongs to, and the
 * caller picks one from it. The list comes from the browser, because
 * it is the caller's own memberships and the plugin's endpoint serves it.
 *
 * Membership data is loaded by the browser query and is scoped to the
 * signed-in caller. The route owns the query and passes its result and
 * callbacks into the visual selection component.
 */
export default function Page() {
  const organizations = useMyOrganizationsWithPlans()

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 lg:px-6 xl:px-10">
      <div className="flex w-full flex-col gap-y-4 pt-12 pb-6">
        <h1 className="sr-only">Organizations</h1>
        <section
          aria-labelledby="organization-selection-heading"
          className="flex flex-col gap-y-4"
        >
          <h2 id="organization-selection-heading" className="sr-only">
            Choose an organization
          </h2>
          <OrganizationsSelection
            organizations={organizations}
            onChoose={(organizationId) => selectOrganization(organizationId)}
            onCreate={createOrganization}
          />
        </section>
      </div>
    </div>
  )
}
