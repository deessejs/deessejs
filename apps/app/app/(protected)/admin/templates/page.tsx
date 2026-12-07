import { requireAdmin } from "@/lib/admin-auth"
import { orpc } from "@/lib/orpc"
import { AdminTemplatesPage } from "@/components/admin/templates/admin-templates-page"

export default async function Page() {
  await requireAdmin()
  const result = await orpc.admin.templates.list()

  return (
    <section aria-labelledby="admin-templates-heading">
      <AdminTemplatesPage
        templates={result.templates}
        heading={
          <div className="flex flex-col gap-2">
            <h1
              id="admin-templates-heading"
              className="text-3xl font-bold tracking-tight"
            >
              Templates
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage the official catalog and its GitHub repository snapshots.
            </p>
          </div>
        }
      />
    </section>
  )
}
