import { connection } from "next/server"
import {
  OrganizationsInteractionsProvider,
} from "./_components/organizations-interactions"
import {
  OrganizationsSelectionStatus,
  OrganizationsToolbar,
} from "./_components/organizations-selection-controls"
import { OrganizationsCards } from "./_components/organizations-cards"

/**
 * The page lists every organization the caller belongs to, and the
 * caller picks one from it. The list comes from the browser, because
 * it is the caller's own memberships and the plugin's endpoint serves it.
 *
 * The page renders at request time. The request guard is the gate, and
 * a page whose content is about the caller must not be a cached document.
 */
export default async function Page() {
  await connection()

  return (
    <OrganizationsInteractionsProvider>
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
            <OrganizationsToolbar />
            <OrganizationsSelectionStatus />
            <OrganizationsCards />
          </section>
        </div>
      </div>
    </OrganizationsInteractionsProvider>
  )
}
