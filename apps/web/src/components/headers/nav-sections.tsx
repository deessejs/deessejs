"use client"

import Link from "next/link"
import {
  NavigationMenu,
  NavigationMenuList,
} from "@workspace/ui/components/navigation-menu"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"
import { cn } from "@workspace/ui/lib/utils"

import { NAV_SECTIONS, isNavActive, externalProps } from "@/components/headers/nav-sections-data"
export { isNavActive } from "@/components/headers/nav-sections-data"
import { DesktopLink, DesktopDropdown } from "@/components/headers/nav-sections-desktop"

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
    </nav>
  )
}

/** Plain top-level link for sections without a dropdown. */
