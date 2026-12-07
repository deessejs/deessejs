import { requireAdmin } from "@/lib/admin-auth"
import { FeatureFlagsPage } from "@/components/admin/feature-flags-page"

export default async function Page() {
  await requireAdmin()
  return (
    <section aria-labelledby="feature-flags-heading">
      <FeatureFlagsPage
        heading={
          <header className="flex flex-col gap-2">
            <h1
              id="feature-flags-heading"
              className="text-3xl font-bold tracking-tight"
            >
              Feature flags
            </h1>
            <p className="text-sm text-muted-foreground">
              Control ordinary-user access to the local managed databases pilot.
            </p>
          </header>
        }
      />
    </section>
  )
}
