import { AdminProjectInquiriesPage } from "@/components/admin/project-inquiries/admin-project-inquiries-page"
import { requireAdmin } from "@/lib/admin-auth"

export default async function Page() {
  await requireAdmin()
  return (
    <section aria-labelledby="project-inquiries-heading">
      <AdminProjectInquiriesPage
        heading={
          <header className="flex flex-col gap-2">
            <h1
              id="project-inquiries-heading"
              className="text-3xl font-bold tracking-tight"
            >
              Project inquiries
            </h1>
            <p className="text-sm text-muted-foreground">
              Review and track requests submitted by prospective customers.
            </p>
          </header>
        }
      />
    </section>
  )
}
