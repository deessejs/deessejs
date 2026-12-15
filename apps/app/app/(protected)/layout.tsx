import type { ReactNode } from "react"
import { AdminOnly } from "@/components/admin/admin-only.tsx"
import { AdminBubble } from "@/components/admin/admin-bubble"
import { getCurrentAdmin } from "@/lib/admin-auth"

/**
 * Passthrough for the `(protected)` route group.
 *
 * The proxy at `apps/app/proxy.ts` is the authoritative auth + email
 * verification gate: anything matching `PROTECTED_PREFIXES` without a
 * valid session is bounced to `/login`, and an unverified user is
 * bounced to `/verify-email`. The layout reads the current administrator
 * status for the shared Admin bubble and leaves each surface to render
 * its own shell.
 *
 * The route group exists as the anchor under which the workspace,
 * account settings, and `admin/` sit as siblings. Each surface owns
 * its own shell. Future cross-cutting UI for all authenticated
 * surfaces has a natural home here.
 */
export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode
}) {
  const admin = await getCurrentAdmin()

  return (
    <>
      {children}
      <AdminOnly isAdmin={admin !== null}>
        <AdminBubble />
      </AdminOnly>
    </>
  )
}
