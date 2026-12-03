import type { ReactNode } from "react"
import { notFound } from "next/navigation"

import { Badge } from "@workspace/ui/components/badge"
import { getCurrentAdmin } from "@/lib/admin-auth"

type AdminOnlyProps = {
  children: ReactNode
  unauthorized?: "hide" | "notFound"
  emphasize?: boolean
}

/**
 * Render server-side UI only for the current global administrator.
 * This is a presentation guard. API routes and server actions still
 * need their own authorization checks.
 *
 * Use the default `unauthorized="hide"` for navigation entries and
 * fragments. Use `unauthorized="notFound"` to return a 404 for a page.
 * Set `emphasize` to append a discreet, accessible Admin badge.
 */
export async function AdminOnly({
  children,
  unauthorized = "hide",
  emphasize = false,
}: AdminOnlyProps) {
  const admin = await getCurrentAdmin()

  if (!admin) {
    if (unauthorized === "notFound") notFound()
    return null
  }

  return (
    <>
      {children}
      {emphasize ? (
        <Badge variant="outline" className="ml-2">
          Admin
        </Badge>
      ) : null}
    </>
  )
}
