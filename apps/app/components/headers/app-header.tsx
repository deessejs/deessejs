import type { ReactNode } from "react"
import Link from "next/link"

import { APP_NAME, WEB_URL } from "@/lib/app-config"

/**
 * The header the authenticated surfaces share.
 *
 * The brand link goes to the marketing site. The header is the same on
 * every authenticated surface, so the chrome reads the same from one
 * surface to the next.
 *
 * Slots make it fit the surfaces that need more or less. The `leading`
 * slot renders before the brand, which is where the workspace puts the
 * button that opens the rail. The `account` slot carries the account
 * menu. A surface whose rail already carries the menu leaves it out, so
 * the viewport never shows the same menu twice.
 */
export function AppHeader({
  leading,
  account,
  trailing,
}: {
  leading?: ReactNode
  account?: ReactNode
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
        {trailing}
        {account}
      </div>
    </header>
  )
}
