import { notFound } from "next/navigation"
import { DesignSystemEditor } from "@/components/admin/design-system/editor"

export default async function Page({ params }: { params: { itemId: string } }) {
  const { itemId } = params
  if (itemId !== "components" && itemId !== "sections") notFound()
  return <DesignSystemEditor kind={itemId === "components" ? "component" : "section"} />
}
