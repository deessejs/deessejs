"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { usePathname } from "next/navigation"
import { Search } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import {
  SiteHeader as SiteHeaderShell,
  SiteLogo,
} from "@workspace/ui/components/site-header"
import { APP_NAME } from "@/lib/app-config"

import { useSearchDialogStore } from "@/lib/search/store"

import { NavSections } from "@/components/headers/nav-sections"

/**
 * Marketing site header. Sticky with a solid `bg-background` (no
 * opacity, no backdrop blur). Desktop uses the shadcn NavigationMenu
 * primitive (Radix) for the four top-level sections; mobile collapses
 * into a Sheet with categories rendered as nested groups.
 *
 * This file is `"use client"` because `NavSections` (Radix
 * NavigationMenu) and the search dialog need browser-side state.
 * The cross-app auth UI lives in `user-menu.tsx` (also `"use client"`)
 * and is rendered into the `rightSlot` / `mobileMenuSlot` props from
 * a Server Component parent (typically `site-header-server.tsx`) —
 * that lets the URL resolved by `withRelatedProject` (which reads
 * server-only env vars) flow into the Client Component as a
 * serializable string. See the doc comment on
 * `<UserMenuServer />` for the rationale.
 *
 * Both DesktopNav and MobileNav read from the same NAV_SECTIONS list
 * in nav-sections.tsx — adding a link once updates both viewports.
 */
export function SiteHeader({
  rightSlot,
  mobileMenuSlot,
}: {
  rightSlot: ReactNode
  mobileMenuSlot: ReactNode
}) {
  const pathname = usePathname()
  const openSearch = useSearchDialogStore((s) => s.open)

  return (
    <SiteHeaderShell
      brandSlot={
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-semibold"
          aria-label={`${APP_NAME} home`}
        >
          <SiteLogo />
          <span className="hidden sm:inline">{APP_NAME}</span>
        </Link>
      }
      mobileBrandSlot={
        <Link href="/" className="text-lg font-semibold">
          {APP_NAME}
        </Link>
      }
      leftSlot={<NavSections pathname={pathname} variant="desktop" />}
      rightSlot={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={openSearch}
            aria-label="Search content"
            aria-keyshortcuts="Meta+K Control+K"
            className="hidden items-center gap-2 px-3 sm:flex"
          >
            <Search className="size-4 text-muted-foreground" />
            <span className="text-muted-foreground">Search content</span>
            <kbd className="ml-2 hidden font-mono text-[10px] text-muted-foreground/60 md:inline">
              ⌘K
            </kbd>
          </Button>
          {rightSlot}
        </>
      }
      mobileMenuSlot={
        <>
          {mobileMenuSlot}
          <NavSections pathname={pathname} variant="mobile" />
        </>
      }
    />
  )
}
