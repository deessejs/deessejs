"use client"

import Link from "next/link"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@workspace/ui/components/navigation-menu"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"
import { cn } from "@workspace/ui/lib/utils"

type NavItem = {
  label: string
  href: string
  description?: string
  external?: boolean
  comingSoon?: boolean
  desktopColumn?: 1 | 2
}

/** A vertical category inside a section dropdown (header + stacked items). */
type NavCategory = {
  /** Short uppercase-ish label shown above the items (Learn, Use Cases, ...). */
  label: string
  items: ReadonlyArray<NavItem>
}

type NavSection = {
  label: string
  /** Top-level href used when the section has no dropdown (Pricing, Enterprise). */
  href?: string
  /** Vertical categories shown inside the dropdown. */
  categories?: ReadonlyArray<NavCategory>
}

/**
 * Single source of truth for the marketing site nav. Both the desktop
 * NavigationMenu (Radix) and the mobile Sheet read from this list.
 *
 * Categories mirror the pattern at vercel.com: a top-level section
 * opens a dropdown with vertical category headers (Learn / Use Cases /
 * Explore, Templates / Ecosystem). Enterprise and Pricing are
 * plain links because they have a single destination.
 */
const NAV_SECTIONS: ReadonlyArray<NavSection> = [
  {
    label: "Products",
    categories: [
      {
        label: "Templates",
        items: [
          {
            label: "Browse templates",
            href: "/templates",
            description: "The full catalog, installable from the CLI",
          },
          {
            label: "Blocks",
            href: "/blocks",
            description: "Discover capability blocks for DeesseJS projects",
          },
          {
            label: "CLI",
            href: "/cli",
            description: "deessejs init / list / info",
          },
        ],
      },
      {
        label: "Ecosystem",
        items: [
          {
            label: "Errors",
            href: "https://errors.deessejs.com",
            description: "Structured error tracking",
            external: true,
          },
          {
            label: "FP",
            href: "https://fp.deessejs.com",
            description: "Functional primitives",
            external: true,
            desktopColumn: 1,
          },
          {
            label: "DRPC",
            href: "https://drpc.deessejs.com",
            description: "Durable RPC for agent workflows",
            external: true,
            comingSoon: true,
            desktopColumn: 2,
          },
          {
            label: "Collections",
            href: "https://collections.deessejs.com",
            description: "Type-safe data access",
            external: true,
            comingSoon: true,
            desktopColumn: 2,
          },
        ],
      },
    ],
  },
  {
    label: "Resources",
    categories: [
      {
        label: "Learn",
        items: [
          {
            label: "Docs",
            href: "https://docs.deessejs.com",
            description: "The full DeesseJS reference",
            external: true,
          },
          {
            label: "Blog",
            href: "/blog",
            description: "Posts and announcements",
          },
          {
            label: "Changelog",
            href: "/changelog",
            description: "Release notes and version history",
          },
          {
            label: "Knowledge Base",
            href: "/knowledge-base",
            description: "How-tos and reference material",
          },
        ],
      },
      {
        label: "Use cases",
        items: [
          {
            label: "SaaS apps",
            href: "/use-cases/saas-apps",
            description:
              "Multi-tenant B2B SaaS with auth, billing, and a working dashboard on day one",
          },
          {
            label: "AI products",
            href: "/use-cases/ai-products",
            description:
              "RAG, chat, and agents wired against the same contracts your app uses",
          },
          {
            label: "Landing pages",
            href: "/use-cases/landing-pages",
            description:
              "High-converting marketing surfaces, tuned for the B2B SaaS shelf",
          },
        ],
      },
      {
        label: "Explore",
        items: [
          {
            label: "Customers",
            href: "/customers",
            description: "Who builds on DeesseJS",
          },
          {
            label: "Templates",
            href: "/templates",
            description: "The full template catalog",
          },
          {
            label: "Blocks",
            href: "/blocks",
            description: "Discover capability blocks for DeesseJS projects",
          },
          {
            label: "Ecosystem",
            href: "/ecosystem",
            description: "The apps, SDKs, and contracts that ship together",
          },
          {
            label: "Stack",
            href: "/stack",
            description:
              "The hosting, database, auth, and billing providers we ship against",
          },
        ],
      },
    ],
  },
  {
    label: "Enterprise",
    href: "/enterprise",
  },
  {
    label: "Pricing",
    href: "/pricing",
  },
]

export const isNavActive = (pathname: string, href: string): boolean => {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

const externalProps = (external?: boolean) =>
  external
    ? { target: "_blank" as const, rel: "noopener noreferrer" as const }
    : {}

/**
 * Renders the marketing site nav tree. `variant` selects between the
 * Radix NavigationMenu (desktop, with dropdowns) and a flat nested
 * stack (mobile, used inside the Sheet). The active-link state is
 * passed in from the parent (which has `usePathname()`) because
 * NavSections is rendered inside SiteHeader.
 */
export function NavSections({
  pathname,
  variant,
}: {
  pathname: string
  variant: "desktop" | "mobile"
}) {
  if (variant === "desktop") {
    return (
      <NavigationMenu viewport={true} aria-label="Primary">
        <NavigationMenuList>
          {NAV_SECTIONS.map((section) =>
            section.categories ? (
              <DesktopDropdown key={section.label} section={section} />
            ) : (
              <DesktopLink
                key={section.label}
                section={section}
                pathname={pathname}
              />
            )
          )}
        </NavigationMenuList>
      </NavigationMenu>
    )
  }

  const productsSection = NAV_SECTIONS.find(
    (section) => section.label === "Products"
  )
  const resourcesSection = NAV_SECTIONS.find(
    (section) => section.label === "Resources"
  )
  const generalLinks = NAV_SECTIONS.filter(
    (section) =>
      section.label !== "Products" &&
      section.label !== "Resources" &&
      Boolean(section.href)
  )

  return (
    <nav aria-label="Primary mobile" className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h3 className="text-label-13 font-semibold tracking-wider text-muted-foreground uppercase">
          General
        </h3>
        <ul className="flex flex-col gap-3">
          {generalLinks.map((section) => (
            <li key={section.label}>
              <Link
                href={section.href ?? "#"}
                className={cn(
                  "text-sm font-medium",
                  isNavActive(pathname, section.href ?? "")
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {section.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {productsSection?.categories ? (
        <div className="flex flex-col gap-3">
          <h3 className="text-label-13 font-semibold tracking-wider text-muted-foreground uppercase">
            Products
          </h3>
          <Accordion type="multiple" className="w-full">
            {productsSection.categories.map((category) => (
              <AccordionItem
                key={category.label}
                value={`products-${category.label}`}
                className="border-border"
              >
                <AccordionTrigger className="py-2 text-sm font-medium hover:no-underline">
                  {category.label}
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="flex flex-col gap-2 pb-1">
                    {category.items.map((item) => (
                      <li key={item.label}>
                        {item.comingSoon ? (
                          <span className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
                            {item.label}
                            <span className="text-xs">Coming soon</span>
                          </span>
                        ) : (
                          <Link
                            href={item.href}
                            className="text-sm text-foreground transition-colors hover:text-foreground/70"
                            {...externalProps(item.external)}
                          >
                            {item.label}
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      ) : null}

      {resourcesSection?.categories ? (
        <div className="flex flex-col gap-3">
          <h3 className="text-label-13 font-semibold tracking-wider text-muted-foreground uppercase">
            Resources
          </h3>
          <Accordion type="multiple" className="w-full">
            {resourcesSection.categories.map((category) => (
              <AccordionItem
                key={category.label}
                value={`resources-${category.label}`}
                className="border-border"
              >
                <AccordionTrigger className="py-2 text-sm font-medium hover:no-underline">
                  {category.label}
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="flex flex-col gap-2 pb-1">
                    {category.items.map((item) => (
                      <li key={item.label}>
                        <Link
                          href={item.href}
                          className="text-sm text-foreground transition-colors hover:text-foreground/70"
                          {...externalProps(item.external)}
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      ) : null}
    </nav>
  )
}

/** Plain top-level link for sections without a dropdown. */
function DesktopLink({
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
function DesktopDropdown({ section }: { section: NavSection }) {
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
