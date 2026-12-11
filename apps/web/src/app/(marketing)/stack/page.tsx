import Link from "next/link"
import type { Metadata } from "next"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb"
import { H1, H2 } from "@workspace/ui/components/typography"
import { Separator } from "@workspace/ui/components/separator"

import { APP_CONFIG } from "@/lib/app-config"
import {
  STACK_CATEGORY_LABELS,
  STACK_CATEGORY_ORDER,
  STACK_PROVIDERS,
  type StackCategory,
} from "@/lib/seo/stack"
import { buildStackItemListJsonLd } from "@/lib/seo/stack-jsonld"
import { StackProviderCard } from "@/components/pages/stack-provider-card"

export const metadata: Metadata = {
  title: "Stack",
  description:
    "The hosting, database, cache, auth, queue, billing, observability, email, and ORM providers used across DeesseJS apps.",
  alternates: {
    canonical: "/stack",
  },
  openGraph: {
    title: "Stack",
    description:
      "The hosting, database, cache, auth, queue, billing, observability, email, and ORM providers used across DeesseJS apps.",
    siteName: APP_CONFIG.name,
    locale: "en_US",
    url: "/stack",
  },
  twitter: {
    card: "summary_large_image",
    title: "Stack",
    description:
      "The hosting, database, cache, auth, queue, billing, observability, email, and ORM providers used across DeesseJS apps.",
  },
}

/**
 * Stack at /stack.
 *
 * Public, single-page reference for the providers that ship with
 * DeesseJS apps. Two audiences:
 *   - Humans: a fast "what runs where" overview, grouped by role,
 *     with links out to each provider's homepage.
 *   - Crawlers: a single ItemList JSON-LD node that enumerates
 *     the same providers as Service entries, published by the
 *     Organization (via `apps/web/src/lib/seo/organization.ts`).
 *
 * Layout:
 *   ┌─ Breadcrumb ────────────────────────────────────────────┐
 *   ├─ Hero (eyebrow + H1 + lead) ─────────────────────────────┤
 *   ├─ Grouped provider grid (one section per category) ────────┤
 *   └─ Read-next nav to /about, /manifesto, /ecosystem ─────────┘
 *
 * The provider data lives in `apps/web/src/lib/seo/stack.ts` so
 * the same source feeds the JSON-LD factory and the visual
 * presentation. Order matches the editorial reading order;
 * `STACK_CATEGORY_ORDER` makes that explicit.
 */
export default function StackPage() {
  const itemListJsonLd = JSON.stringify(buildStackItemListJsonLd())

  const grouped = STACK_CATEGORY_ORDER.map((category) => ({
    category,
    providers: STACK_PROVIDERS.filter(
      (provider) => provider.category === category
    ),
  })).filter((group) => group.providers.length > 0)

  return (
    <>
      <script
        type="application/ld+json"
        // ItemList JSON-LD. The publisher link is the global
        // Organization @id, so this list joins the same entity
        // graph that the root WebSite and every Article already
        // reference. See `lib/seo/stack-jsonld.ts` for the full
        // shape and the rationale on `itemListOrder`.
        dangerouslySetInnerHTML={{ __html: itemListJsonLd }}
      />

      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Stack</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="mx-auto max-w-4xl py-16">
        <header className="flex flex-col gap-4">
          <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
            Stack
          </p>
          <H1>The providers DeesseJS apps are built with.</H1>
          <p className="max-w-3xl text-copy-20 leading-7 text-muted-foreground [&:not(:first-child)]:mt-0">
            Hosting, database, cache, auth, queue, billing, observability,
            email, and ORM. Each template uses the providers it needs, with
            typed contracts that keep replacements straightforward.
          </p>
        </header>

        <Separator />

        {grouped.map(({ category, providers }) => (
          <StackCategorySection
            key={category}
            category={category}
            providers={providers}
          />
        ))}

        <Separator />

        <nav aria-label="Related pages" className="flex flex-col gap-6">
          <H2>Read next</H2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Link
              href="/about"
              className="flex flex-col gap-1 rounded-lg border border-border p-4 transition-colors hover:bg-accent/30"
            >
              <span className="text-label-14 font-semibold text-foreground">
                About
              </span>
              <span className="text-copy-13 text-muted-foreground">
                What DeesseJS is, who edits it, and how to reach us.
              </span>
            </Link>
            <Link
              href="/manifesto"
              className="flex flex-col gap-1 rounded-lg border border-border p-4 transition-colors hover:bg-accent/30"
            >
              <span className="text-label-14 font-semibold text-foreground">
                Manifesto
              </span>
              <span className="text-copy-13 text-muted-foreground">
                The beliefs that shape how DeesseJS builds software.
              </span>
            </Link>
            <Link
              href="/ecosystem"
              className="flex flex-col gap-1 rounded-lg border border-border p-4 transition-colors hover:bg-accent/30"
            >
              <span className="text-label-14 font-semibold text-foreground">
                Ecosystem
              </span>
              <span className="text-copy-13 text-muted-foreground">
                The apps, SDKs, and shared contracts that ship together.
              </span>
            </Link>
          </div>
        </nav>
      </div>
    </>
  )
}

function StackCategorySection({
  category,
  providers,
}: {
  category: StackCategory
  providers: ReadonlyArray<(typeof STACK_PROVIDERS)[number]>
}) {
  return (
    <section
      id={`stack-category-${category}`}
      className="flex flex-col gap-4"
      aria-labelledby={`stack-category-heading-${category}`}
    >
      <h2
        id={`stack-category-heading-${category}`}
        className="text-heading-32 tracking-tight"
      >
        {STACK_CATEGORY_LABELS[category]}
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {providers.map((provider) => (
          <StackProviderCard key={provider.slug} provider={provider} />
        ))}
      </div>
    </section>
  )
}
