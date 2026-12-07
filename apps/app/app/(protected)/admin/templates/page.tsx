import { requireAdmin } from "@/lib/admin-auth"
import { orpc } from "@/lib/orpc"
import {
  AdminTemplateCreateButton,
  AdminTemplateEditorProvider,
} from "@/components/admin/templates/admin-template-editor"
import { AdminTemplateDraftDeletionProvider } from "@/components/admin/templates/admin-template-draft-deletion"
import { AdminTemplatesCatalog } from "@/components/admin/templates/admin-templates-catalog"

export default async function Page() {
  await requireAdmin()
  const result = await orpc.admin.templates.list()

  return (
    <AdminTemplateEditorProvider>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-bold tracking-tight">Templates</h1>
            <p className="text-sm text-muted-foreground">
              Manage the official catalog and its GitHub repository snapshots.
            </p>
          </div>
          <AdminTemplateCreateButton label="Add template" />
        </header>

        <AdminTemplateDraftDeletionProvider>
          <section aria-labelledby="admin-template-catalog-heading">
            <h2 id="admin-template-catalog-heading" className="sr-only">
              Official template catalog
            </h2>
            <AdminTemplatesCatalog templates={result.templates} />
          </section>
        </AdminTemplateDraftDeletionProvider>
      </div>
    </AdminTemplateEditorProvider>
  )
}
