import { notFound } from "next/navigation"
import { DesignSystemEditor } from "@/components/admin/screens/design-system-editor.tsx"
import { orpc } from "@/lib/orpc"

export default async function DesignSystemItemEditScreen({
  params,
}: {
  params: { itemId: string; registryItemId: string }
}) {
  const { itemId, registryItemId } = params
  if (itemId !== "components" && itemId !== "sections") notFound()
  const item = await orpc.admin.designSystem.get({ itemId: registryItemId })
  const expectedKind = itemId === "components" ? "component" : "section"
  if (item.item.kind !== expectedKind) notFound()
  return <DesignSystemEditor initial={item} />
}
