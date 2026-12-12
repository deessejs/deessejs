import { redirect } from "next/navigation"
import type { ReactNode } from "react"

export default async function Page(): Promise<ReactNode> {
  redirect("/admin/design-system/components/new")
}
