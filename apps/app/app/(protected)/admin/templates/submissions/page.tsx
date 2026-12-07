import { requireAdmin } from "@/lib/admin-auth"
import { orpc } from "@/lib/orpc"
import { AdminTemplateSubmissionsPage } from "@/components/admin/templates/admin-template-submissions-page"

export default async function Page() {
  await requireAdmin()
  const result = await orpc.admin.templates.publications.list()

  return (
    <section aria-labelledby="template-publication-requests-heading">
      <AdminTemplateSubmissionsPage
        submissions={result.submissions}
        heading={
          <header className="flex flex-col gap-2">
            <h1
              id="template-publication-requests-heading"
              className="text-3xl font-bold tracking-tight"
            >
              Publication requests
            </h1>
            <p className="text-sm text-muted-foreground">
              Review the exact repository revision and presentation that will be
              published in the community catalog.
            </p>
          </header>
        }
      />
    </section>
  )
}
