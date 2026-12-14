import type { ReactNode } from "react"
import { cookies } from "next/headers"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@workspace/ui/components/sidebar"
import { SIDEBAR_COOKIE_NAME } from "@workspace/ui/lib/sidebar"

import { AppHeader } from "@/components/headers/app-header"
import { AdminSidebar } from "@/components/sidebars/admin-sidebar"

/**
 * Layout for the `/admin/*` route area (RFC: "DeesseJS Administration
 * Routes — V1" §6.2).
 *
 * Admin is a sibling of the workspace under `(protected)` and owns a
 * dedicated sidebar because workspace navigation is organization-specific.
 *
 * Deesse's registered Admin renderer owns session and role checks.
 * This component preserves the existing product shell and navigation.
 */
export async function AdminLayout({
  children,
}: {
  children: ReactNode
}) {
  const cookieStore = await cookies()
  const defaultOpen = cookieStore.get(SIDEBAR_COOKIE_NAME)?.value !== "false"

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AdminSidebar />
      <SidebarInset>
        <AppHeader leading={<SidebarTrigger />} user={false} />
        <main className="flex-1 p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}
