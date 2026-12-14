"use client"

import Link from "next/link"
import { NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuTrigger, navigationMenuTriggerStyle } from "@workspace/ui/components/navigation-menu"
import { cn } from "@workspace/ui/lib/utils"
import { isNavActive, externalProps } from "@/components/headers/nav-sections-data"
import type { NavCategory, NavSection } from "@/components/headers/nav-sections-data"

export function DesktopLink({
  section,
  pathname,
}: {
  section: NavSection
  pathname: string
}) {
  const active = section.href ? isNavActive(pathname, section.href) : false
  return (
    <NavigationMenuItem>
      {/*
       * Plain Link inside the NavigationMenuItem, sized via
       * navigationMenuTriggerStyle() so it lines up with the
       * NavigationMenuTrigger siblings. We don't use
       * NavigationMenuLink here because Radix's primitive carries
       * its own `data-[active=true]:text-accent-foreground` style
       * that wins specificity battles against `text-muted-foreground`
       * and flips the colour on the active route.
       */}
      <Link
        href={section.href ?? "#"}
        className={cn(
          navigationMenuTriggerStyle(),
          "px-2.5",
          "text-muted-foreground hover:text-foreground focus-visible:text-foreground",
          active && "text-foreground"
        )}
      >
        {section.label}
      </Link>
    </NavigationMenuItem>
  )
}

/** Section with a multi-column dropdown panel grouped by vertical categories. */
export function DesktopDropdown({ section }: { section: NavSection }) {
  const columnCount = section.categories?.length ?? 1
  // Wider panel when there are more columns.
  const widthClass =
    columnCount >= 3
      ? "w-[640px]"
      : columnCount === 2
        ? "w-[480px]"
        : "w-[280px]"

  return (
    <NavigationMenuItem>
      <NavigationMenuTrigger
        className={cn(
          navigationMenuTriggerStyle(),
          "px-2.5",
          "text-muted-foreground hover:text-foreground data-[state=open]:text-foreground"
        )}
      >
        {section.label}
      </NavigationMenuTrigger>
      <NavigationMenuContent>
        <div className={cn("grid gap-6 p-4", widthClass)}>
          <ul
            className={cn(
              "grid gap-6",
              columnCount === 1 && "grid-cols-1",
              columnCount === 2 && "grid-cols-2",
              columnCount >= 3 && "grid-cols-3"
            )}
          >
            {section.categories?.map((category) => (
              <li key={category.label}>
                <DesktopCategoryColumn category={category} />
              </li>
            ))}
          </ul>
        </div>
      </NavigationMenuContent>
    </NavigationMenuItem>
  )
}

/** Single category column inside the desktop dropdown. */
function DesktopCategoryColumn({ category }: { category: NavCategory }) {
  const hasDesktopColumns = category.items.some(
    (item) => item.desktopColumn !== undefined
  )
  const columns = hasDesktopColumns
    ? [
        {
          key: "shipping",
          items: category.items.filter(
            (item) => item.desktopColumn === 1 || item.desktopColumn === undefined
          ),
        },
        {
          key: "coming-soon",
          items: category.items.filter((item) => item.desktopColumn === 2),
        },
      ]
    : [{ key: "default", items: category.items }]
  return (
    <div className="flex flex-col gap-2">
      <span className="text-label-13 font-semibold tracking-wider text-muted-foreground uppercase">
        {category.label}
      </span>
      <div className={cn("grid gap-3", columns.length > 1 && "grid-cols-2")}>
        {columns.map((column) => (
          <ul key={column.key} className="flex flex-col gap-1">
            {column.items.map((item) => (
              <li key={item.label}>
                {item.comingSoon ? (
                  <div className="flex min-h-9 flex-col justify-center rounded-md px-3 py-2 text-muted-foreground">
                    <span className="text-sm font-medium">{item.label}</span>
                    <span className="text-xs">Coming soon</span>
                  </div>
                ) : (
                  <NavigationMenuLink asChild>
                    <Link
                      href={item.href}
                      className="text-foreground hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground"
                      {...externalProps(item.external)}
                    >
                      <span className="text-sm font-medium">{item.label}</span>
                      {item.description ? (
                        <span className="text-xs text-muted-foreground group-hover:text-accent-foreground/80">
                          {item.description}
                        </span>
                      ) : null}
                    </Link>
                  </NavigationMenuLink>
                )}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
}
