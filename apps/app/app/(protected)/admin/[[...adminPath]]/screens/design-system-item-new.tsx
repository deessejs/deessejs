import { notFound } from "next/navigation"
import { DesignSystemEditor } from "@/app/(protected)/admin/[[...adminPath]]/screens/design-system-editor"

export default async function DesignSystemItemNewScreen({ params }: { params: { itemId: string } }) {
  const { itemId } = params
  if (itemId !== "components" && itemId !== "sections") notFound()
  return <DesignSystemEditor kind={itemId === "components" ? "component" : "section"} />
}
