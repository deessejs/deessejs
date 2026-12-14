import { redirect } from "next/navigation"
import type { ReactNode } from "react"

export default async function DesignSystemRedirectScreen(): Promise<ReactNode> {
  redirect("/admin/design-system/components")
}
