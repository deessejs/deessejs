"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  REFERENCE_NAV_GROUPS,
  REFERENCE_PAGES,
  type ReferencePageId,
} from "@/components/design-system/data"

function PageLink({ id }: { id: ReferencePageId }) {
  const page = REFERENCE_PAGES[id]
  const pathname = usePathname()
  const active = pathname === page.path

  return (
    <Link
      href={page.path}
      aria-current={active ? "page" : undefined}
      className={`block rounded-sm px-2 py-1.5 text-copy-13 transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${active ? "bg-muted text-foreground" : "text-muted-foreground"}`}
    >
      {page.title}
    </Link>
  )
}

function NavigationGroups() {
  return (
    <nav
      aria-label="Visual design system pages"
      data-testid="design-system-navigation"
    >
      <ul className="space-y-6">
        {REFERENCE_NAV_GROUPS.map((group) => (
          <li key={group.title}>
            <h2 className="mb-1 text-label-12 font-semibold tracking-wider text-muted-foreground uppercase">
              <PageLink id={group.indexId} />
            </h2>
            {group.pageIds.length > 0 ? (
              <ul className="ml-1 border-l border-border pl-2">
                {group.pageIds.map((id) => (
                  <li key={id}>
                    <PageLink id={id} />
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function ReferenceNavigation() {
  return (
    <>
      <details className="rounded-md border border-border bg-card p-4 lg:hidden">
        <summary className="cursor-pointer text-label-14 font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          Browse reference pages
        </summary>
        <div className="mt-5">
          <NavigationGroups />
        </div>
      </details>
      <aside className="hidden self-start lg:sticky lg:top-24 lg:block">
        <p className="mb-4 text-label-13 text-muted-foreground">
          Visual reference
        </p>
        <NavigationGroups />
      </aside>
    </>
  )
}
