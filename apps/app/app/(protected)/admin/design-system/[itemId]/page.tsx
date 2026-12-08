import { notFound } from "next/navigation"
import { requireAdmin } from "@/lib/admin-auth"
import { orpc } from "@/lib/orpc"
import { DesignSystemEditor } from "@/components/admin/design-system/editor"

export default async function DesignSystemItemPage({
  params,
}: {
  params: Promise<{ itemId: string }>
}) {
  await requireAdmin()
  const { itemId } = await params
  try {
    const item = await orpc.admin.designSystem.get({ itemId })
    return (
      <div className="mx-auto max-w-5xl">
        <DesignSystemEditor initial={item} />
      </div>
    )
  } catch (error) {
    if (error instanceof Error && error.message.includes("NOT_FOUND"))
      notFound()
    throw error
  }
}
