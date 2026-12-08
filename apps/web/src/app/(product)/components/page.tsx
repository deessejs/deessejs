import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"

import { calculateCatalogCounts } from "@/components/catalog/catalog-counts"
import { CatalogBrowserShell } from "@/components/catalog/catalog-browser-shell"
import { CatalogCategoryGrid } from "@/components/catalog/catalog-category-grid"
import { CatalogSidebar } from "@/components/catalog/catalog-sidebar"
import { ComponentCardPreview } from "@/components/catalog/components/card-preview"
import { getComponentIcon } from "@/components/catalog/components/icons"
import { CATALOGUE_COMPONENTS } from "@/components/catalog/components/catalogue"
import { COMPONENT_CATEGORIES } from "@/components/catalog/components/categories"
import {
  getPublishedDesignSystemItems,
  getDesignSystemCategory,
  registryItemUrl,
} from "@/lib/published-design-system"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Components",
  description:
    "Production-ready primitives every DeesseJS template ships with. Browse by category, copy any card for the detail page.",
}

/**
 * Components catalogue index at `/components`.
 *
 * Two-column layout: nav sidebar on the left, category grid on
 * the right. Each grid card is one category (Buttons, Inputs,
 * Badges). The wrapper (border, bg, diagonal stripes) and the
 * final 2-col CTA come from `(product)/components/layout.tsx`.
 *
 * Inlined from the previously-separate `ComponentBrowser` and
 * `ComponentGrid` orchestrators. UI is identical.
 */
export default async function ComponentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const query = (await searchParams).q?.trim().toLowerCase() ?? ""
  const publishedItems = (await getPublishedDesignSystemItems()).filter(
    (item) => item.type === "registry:ui"
  )
  const dynamicItems = publishedItems.filter(
    (item) =>
      item.type === "registry:ui" &&
      `${item.title} ${item.description} ${item.name} ${item.categories.join(" ")}`
        .toLowerCase()
        .includes(query)
  )
  // First component of each category drives the index card preview.
  const componentByCategory = new Map(
    COMPONENT_CATEGORIES.map(
      (category) =>
        [
          category.id,
          CATALOGUE_COMPONENTS.find(
            (component) => component.category === category.id
          ),
        ] as const
    )
  )

  // Number of components per category — drives the sidebar count badge.
  const counts = calculateCatalogCounts(
    CATALOGUE_COMPONENTS,
    (component) => component.category
  )

  return (
    <>
      {/* Hero */}
      <header className="relative overflow-hidden border-b border-border">
        <div className="relative z-10 flex flex-col items-center gap-3 px-6 py-16 text-center sm:py-20 lg:py-24">
          <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
            Components
          </p>
          <h1 className="text-heading-40 font-medium tracking-tight text-balance sm:text-heading-48 lg:text-heading-56">
            The design system, browsable.
          </h1>
          <p className="max-w-2xl text-copy-18 leading-7 text-balance text-pretty text-muted-foreground [&:not(:first-child)]:mt-0">
            Buttons, inputs, badges — the primitives every DeesseJS template
            ships with. Click any card for the detail page.
          </p>
        </div>
      </header>

      {/* Two-column browser: sidebar + category grid. */}
      <CatalogBrowserShell
        ariaLabel="Components catalogue"
        withBottomBorder
        sidebar={
          <CatalogSidebar
            heading="Categories"
            basePath="/components"
            entries={COMPONENT_CATEGORIES}
            counts={counts}
          />
        }
      >
        <CatalogCategoryGrid
          columns={3}
          entries={COMPONENT_CATEGORIES.flatMap((category) => {
            const component = componentByCategory.get(category.id)
            if (!component) return []
            const Icon = getComponentIcon(component.slug)
            return [
              {
                id: category.id,
                href: `/components/${category.slug}`,
                ariaLabel: `Browse the ${category.name} category`,
                preview: <ComponentCardPreview slug={component.slug} />,
                title: (
                  <div className="flex items-start gap-3">
                    <Icon
                      aria-hidden
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    />
                    <span>{category.name}</span>
                  </div>
                ),
                description: category.description,
              },
            ]
          })}
        />
      </CatalogBrowserShell>
      {publishedItems.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-6 py-12 lg:px-10">
          <h2 className="mb-5 text-heading-32 font-medium">
            Published registry components
          </h2>
          <form action="/components" className="mb-5 flex gap-2">
            <label className="sr-only" htmlFor="component-search">
              Search published components
            </label>
            <Input
              id="component-search"
              name="q"
              defaultValue={query}
              className="min-w-0 flex-1"
              placeholder="Search published components"
            />
            <Button type="submit" variant="outline">
              Search
            </Button>
          </form>
          {dynamicItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No published components match this search.
            </p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {dynamicItems.map((item) => (
                <li className="rounded-lg border p-5" key={item.name}>
                  <Link
                    className="font-medium underline-offset-4 hover:underline"
                    href={`/components/${getDesignSystemCategory(item)}/${item.name}`}
                  >
                    {item.title}
                  </Link>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {item.description}
                  </p>
                  <Link
                    className="mt-4 inline-block text-sm underline"
                    href={registryItemUrl(item)}
                  >
                    View install payload
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  )
}
