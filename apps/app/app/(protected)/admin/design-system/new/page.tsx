import { requireAdmin } from "@/lib/admin-auth"
import { DesignSystemEditor } from "@/components/admin/design-system/editor"

export default async function NewDesignSystemItemPage() {
  await requireAdmin()
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-6 text-3xl font-bold tracking-tight">
        Add design system item
      </h1>
      <DesignSystemEditor />
    </div>
  )
}
