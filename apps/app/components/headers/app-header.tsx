import type { ReactNode } from "react"
import Link from "next/link"

import { APP_NAME, WEB_URL } from "@/lib/app-config"
import { DashboardSwitcher } from "@/components/headers/dashboard-switcher"
import { NavUser } from "@/components/sidebars/nav-user"

/**
 * The header the authenticated surfaces share.
 *
 * The brand link goes to the marketing site, admins can switch between
 * the workspace and admin dashboards, and `NavUser` carries the account
 * menu. The
 * workspace, the account settings and the administration area each
 * mount it, so the chrome reads the same from one surface to the
 * next.
 *
 * Two slots make it fit the surfaces that need more or less. The
 * `leading` slot renders before the brand, which is where the
 * workspace puts the button that opens the rail. The `user` flag
 * decides whether the account menu is in the header: the workspace
 * shows it in the rail's footer instead, and a viewport with the same
 * menu twice is a redundancy the product does not need.
 */
export function AppHeader({
  leading,
  user = true,
  surface = "workspace",
  trailing,
}: {
  leading?: ReactNode
  user?: boolean
  surface?: "admin" | "workspace"
  trailing?: ReactNode
}) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b px-4">
      <div className="flex min-w-0 items-center gap-2">
        {leading}
        <Link
          href={WEB_URL}
          aria-label={`${APP_NAME}: back to home`}
          className="flex size-8 shrink-0 items-center justify-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <span
            aria-hidden="true"
            className="size-7 bg-contain bg-center bg-no-repeat"
            style={{ backgroundImage: "url('/deessejs-mark.svg')" }}
          />
        </Link>
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <DashboardSwitcher currentSurface={surface} />
        {trailing}
        {user && <NavUser presentation="header" />}
      </div>
    </header>
  )
}
