import { requireAdmin } from "@/lib/admin-auth"
import { AdminProjectInquiriesProvider } from "@/components/admin/project-inquiries/admin-project-inquiries-context"
import { AdminProjectInquiryFilters } from "@/components/admin/project-inquiries/admin-project-inquiry-filters"
import { AdminProjectInquiryResults } from "@/components/admin/project-inquiries/admin-project-inquiry-results"

export default async function Page() {
  await requireAdmin()

  return (
    <AdminProjectInquiriesProvider>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Project inquiries
          </h1>
          <p className="text-sm text-muted-foreground">
            Review and track requests submitted by prospective customers.
          </p>
        </header>

        <section aria-labelledby="project-inquiry-filters-heading">
          <h2 id="project-inquiry-filters-heading" className="sr-only">
            Filter inquiries
          </h2>
          <AdminProjectInquiryFilters />
        </section>

        <section aria-labelledby="project-inquiry-results-heading">
          <h2 id="project-inquiry-results-heading" className="sr-only">
            Inquiry inbox
          </h2>
          <AdminProjectInquiryResults />
        </section>
      </div>
    </AdminProjectInquiriesProvider>
  )
}
