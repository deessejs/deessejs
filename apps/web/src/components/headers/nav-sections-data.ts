export type NavItem = {
  label: string
  href: string
  description?: string
  external?: boolean
  comingSoon?: boolean
  desktopColumn?: 1 | 2
}

/** A vertical category inside a section dropdown (header + stacked items). */
export type NavCategory = {
  /** Short uppercase-ish label shown above the items (Learn, Use Cases, ...). */
  label: string
  items: ReadonlyArray<NavItem>
}

export type NavSection = {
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
export const NAV_SECTIONS: ReadonlyArray<NavSection> = [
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
            label: "Design system",
            href: "/design-system",
            description: "Visual rules and examples for DeesseJS web pages",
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

export const externalProps = (external?: boolean) =>
  external
    ? { target: "_blank" as const, rel: "noopener noreferrer" as const }
    : {}
