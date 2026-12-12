import { notFound } from "next/navigation"
import { orpc } from "@/lib/orpc"
import { DesignSystemEditor } from "@/components/admin/design-system/editor"
import { RegistryListPage } from "@/components/admin/design-system/registry-list-page"

async function getDesignSystemItem(itemId: string) {
  try {
    return await orpc.admin.designSystem.get({ itemId })
  } catch (error) {
    if (error instanceof Error && error.message.includes("NOT_FOUND"))
      return null
    throw error
  }
}

export default async function Page({
  params,
}: {
  params: { itemId: string }
}) {
  const { itemId } = params
  if (itemId === "components") return <RegistryListPage kind="component" />
  if (itemId === "sections") return <RegistryListPage kind="section" />
  const item = await getDesignSystemItem(itemId)
  if (!item) notFound()
  return (
    <div className="mx-auto max-w-5xl">
      <DesignSystemEditor initial={item} />
    </div>
  )
}
