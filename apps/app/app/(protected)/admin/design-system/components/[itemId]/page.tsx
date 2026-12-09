import { notFound } from "next/navigation"
import { DesignSystemEditor } from "@/components/admin/design-system/editor"
import { requireAdmin } from "@/lib/admin-auth"
import { orpc } from "@/lib/orpc"

export default async function Page({ params }: { params: Promise<{ itemId: string }> }) {
  await requireAdmin()
  const { itemId } = await params
  const item = await orpc.admin.designSystem.get({ itemId })
  if (item.item.kind !== "component") notFound()
  return <DesignSystemEditor initial={item} />
}
