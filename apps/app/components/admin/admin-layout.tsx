import type { ReactNode } from "react"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@workspace/ui/components/sidebar"

import { AppHeader } from "@/components/headers/app-header"
import { AdminSidebar } from "@/components/sidebars/admin-sidebar"

/**
 * Layout for the `/admin/*` route area (RFC: "DeesseJS Administration
 * Routes: V1" §6.2).
 *
 * Admin is a sibling of the workspace under `(protected)` and owns a
 * dedicated sidebar because workspace navigation is organization-specific.
 *
 * Deesse's registered Admin renderer owns session and role checks.
 * This component preserves the existing product shell and navigation.
 */
export function AdminLayout({
  children,
  defaultOpen,
  account,
}: {
  children: ReactNode
  defaultOpen: boolean
  account: ReactNode
}) {
  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AdminSidebar account={account} />
      <SidebarInset>
        <AppHeader leading={<SidebarTrigger />} />
        <main className="flex-1 p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}
