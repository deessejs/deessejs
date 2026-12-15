"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { ChevronRight } from "lucide-react"

import { useAuthClient } from "@/hooks/auth/auth-client-provider"
import {
  getAvatarUrl,
  getInitials,
} from "@/components/headers/user-menu-helpers"
import { UserMenuAuthenticated } from "@/components/headers/user-menu-authenticated"

/**
 * Session-aware right-side header control.
 *
 * Three render branches keyed off `authClient.useSession()`:
 *   - isPending: Skeleton placeholder (avoids the flash of an
 *     unauthenticated CTA set before the session resolves).
 *   - session is null: Log in + Get started buttons linking to apps/app.
 *   - session is set: Avatar trigger + DropdownMenu with Dashboard
 *     and Sign out (with a confirmation Dialog, mirroring
 *     apps/app/components/sidebars/nav-user.tsx).
 *
 * The authClient hook is called at the top level of the component,
 * which is a valid React rules-of-hooks context. The repo's
 * `eslint-js/no-restricted-syntax` rule (.oxlintrc.json)
 * bans this call from async callbacks / non-top-level scopes
 * because the underlying signal value would be stale there. The
 * disable directive below restores the top-level call.
 */

function appUrl(path: string, baseUrl: string): string {
  return new URL(path, baseUrl).toString()
}

/**
 * `baseUrl` is resolved server-side by `<UserMenuServer>`
 * (a Server Component) because `withRelatedProject` reads
 * `process.env.VERCEL_RELATED_PROJECTS`, which Vercel only injects
 * at runtime on the server — not in the browser bundle. Passing the
 * resolved URL as a prop lets the Client Component use the
 * preview-aware value without re-reading env at runtime.
 */
export function UserMenu({
  variant,
  baseUrl,
}: {
  variant: "desktop" | "mobile"
  baseUrl: string
}) {
  const authClient = useAuthClient()
  const { data: session, isPending } = authClient.useSession()
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  if (isPending) {
    return variant === "desktop" ? (
      <div
        data-testid="header-user-menu"
        data-pending="true"
        className="size-8 animate-pulse rounded-full bg-muted"
        aria-hidden="true"
      />
    ) : (
      <div
        data-testid="header-user-menu"
        data-pending="true"
        className="h-9 w-full animate-pulse rounded-md bg-muted"
        aria-hidden="true"
      />
    )
  }

  if (!session) {
    const loginHref = appUrl("/login", baseUrl)
    const signupHref = appUrl("/signup", baseUrl)
    if (variant === "desktop") {
      return (
        <div
          data-testid="header-user-menu"
          className="flex items-center gap-1.5"
        >
          <Button asChild variant="outline">
            <Link href={loginHref}>Log in</Link>
          </Button>
          <Button asChild>
            <Link href={signupHref}>
              Get started
              <ChevronRight className="size-3.5" aria-hidden />
            </Link>
          </Button>
        </div>
      )
    }
    return (
      <div
        data-testid="header-user-menu"
        className="mt-auto flex flex-col gap-2"
      >
        <Button asChild variant="outline" className="w-full">
          <Link href={loginHref}>Log in</Link>
        </Button>
        <Button asChild className="w-full">
          <Link href={signupHref}>
            Get started
            <ChevronRight className="size-3.5" aria-hidden />
          </Link>
        </Button>
      </div>
    )
  }

  // Authenticated: render the avatar dropdown.
  const user = session.user
  const avatarUrl = getAvatarUrl(user.email, user.image)
  const initials = getInitials(user.name)
  const dashboardHref = appUrl("/home", baseUrl)

  async function handleLogout() {
    setLoggingOut(true)
    setLogoutDialogOpen(false)
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          // window.location.href (full reload) instead of
          // router.push — the React signal must be cleared
          // and the next paint must show the anonymous
          // CTA set.
          window.location.href = appUrl("/login", baseUrl)
        },
      },
    })
  }

  return (
    <UserMenuAuthenticated
      variant={variant}
      name={user.name}
      email={user.email}
      avatarUrl={avatarUrl}
      initials={initials}
      dashboardHref={dashboardHref}
      logoutDialogOpen={logoutDialogOpen}
      setLogoutDialogOpen={setLogoutDialogOpen}
      loggingOut={loggingOut}
      handleLogout={() => void handleLogout()}
    />
  )
}
