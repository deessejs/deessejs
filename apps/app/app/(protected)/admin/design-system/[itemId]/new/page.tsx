import { notFound } from "next/navigation"
import { DesignSystemEditor } from "@/components/admin/design-system/editor"
import { requireAdmin } from "@/lib/admin-auth"

export default async function Page({ params }: { params: Promise<{ itemId: string }> }) {
  await requireAdmin()
  const { itemId } = await params
  if (itemId !== "components" && itemId !== "sections") notFound()
  return <DesignSystemEditor kind={itemId === "components" ? "component" : "section"} />
}
