import { notFound } from "next/navigation"
import { DesignSystemEditor } from "@/components/admin/design-system/editor"
import { requireAdmin } from "@/lib/admin-auth"
import { orpc } from "@/lib/orpc"

export default async function Page({ params }: { params: Promise<{ itemId: string; registryItemId: string }> }) {
  await requireAdmin()
  const { itemId, registryItemId } = await params
  if (itemId !== "components" && itemId !== "sections") notFound()
  const item = await orpc.admin.designSystem.get({ itemId: registryItemId })
  const expectedKind = itemId === "components" ? "component" : "section"
  if (item.item.kind !== expectedKind) notFound()
  return <DesignSystemEditor initial={item} />
}
