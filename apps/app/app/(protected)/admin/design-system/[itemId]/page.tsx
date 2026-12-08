import { notFound } from "next/navigation"
import { requireAdmin } from "@/lib/admin-auth"
import { orpc } from "@/lib/orpc"
import { DesignSystemEditor } from "@/components/admin/design-system/editor"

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
  params: Promise<{ itemId: string }>
}) {
  await requireAdmin()
  const { itemId } = await params
  const item = await getDesignSystemItem(itemId)
  if (!item) notFound()
  return (
    <div className="mx-auto max-w-5xl">
      <DesignSystemEditor initial={item} />
    </div>
  )
}
