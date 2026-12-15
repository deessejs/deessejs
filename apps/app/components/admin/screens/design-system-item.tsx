import { notFound } from "next/navigation"
import { orpc } from "@/lib/orpc"
import { DesignSystemEditor } from "@/components/admin/screens/design-system-editor.tsx"
import { RegistryList } from "@/components/admin/screens/registry-list.tsx"

async function getDesignSystemItem(itemId: string) {
  try {
    return await orpc.admin.designSystem.get({ itemId })
  } catch (error) {
    if (error instanceof Error && error.message.includes("NOT_FOUND"))
      return null
    throw error
  }
}

export default async function DesignSystemItemScreen({
  params,
}: {
  params: { itemId: string }
}) {
  const { itemId } = params
  if (itemId === "components") return <RegistryList kind="component" />
  if (itemId === "sections") return <RegistryList kind="section" />
  const item = await getDesignSystemItem(itemId)
  if (!item) notFound()
  return (
    <div className="mx-auto max-w-5xl">
      <DesignSystemEditor initial={item} />
    </div>
  )
}
