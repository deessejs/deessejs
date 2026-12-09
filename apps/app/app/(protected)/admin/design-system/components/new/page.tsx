import { requireAdmin } from "@/lib/admin-auth"
import { DesignSystemEditor } from "@/components/admin/design-system/editor"

export default async function Page() {
  await requireAdmin()
  return <DesignSystemEditor kind="component" />
}
