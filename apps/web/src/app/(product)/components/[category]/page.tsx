import type { Metadata } from "next"
import { notFound } from "next/navigation"

import {
  CATEGORY_ORDER,
  getCategory,
} from "@/components/catalog/components/categories"
import { CATALOGUE_COMPONENTS } from "@/components/catalog/components/catalogue"
import { ComponentCategoryBrowserClient } from "@/components/catalog/components/category-browser"
import {
  getPublishedDesignSystemItems,
  getDesignSystemCategory,
  registryItemUrl,
} from "@/lib/published-design-system"

export const dynamic = "force-dynamic"

type Params = { category: string }

export function generateStaticParams(): Array<Params> {
  return CATEGORY_ORDER.map((slug) => ({ category: slug }))
}

export function generateMetadata({
  params,
}: {
  params: Promise<Params>
}): Promise<Metadata> {
  return params.then(({ category }) => {
    const match = getCategory(category)
    if (!match) {
      return { title: "Category not found" }
    }
    return {
      title: `${match.name} — Components`,
      description: match.description,
    }
  })
}

/**
 * /components/[category]
 *
 * Dynamic route — single file catches every category slug. Static
 * params are pre-rendered at build time from `CATEGORY_ORDER`.
 *
 * Unknown slugs hit `notFound()` so a typo'd URL returns 404
 * instead of a placeholder page.
 *
 * Pre-refactor: the body was split across `ComponentPage`,
 * `ComponentCategoryBrowser`, and `ComponentListGrid`. The hero
 * is inlined here; the search-bearing browser lives in
 * `<ComponentCategoryBrowserClient>`.
 */
export default async function CategoryRoute({
  params,
}: {
  params: Promise<Params>
}) {
  const { category } = await params
  const match = getCategory(category)
  if (!match) {
    const items = (await getPublishedDesignSystemItems()).filter(
      (item) =>
        item.type === "registry:ui" &&
        getDesignSystemCategory(item) === category
    )
    if (items.length === 0) notFound()
    return (
      <>
        <header className="border-b border-border px-6 py-16 lg:px-10">
          <h1 className="text-heading-40 font-medium">
            {category.replaceAll("-", " ")}
          </h1>
          <p className="mt-3 text-muted-foreground">
            Published Components in this category.
          </p>
        </header>
        <ul className="mx-auto grid max-w-7xl gap-4 px-6 py-10 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li className="rounded-lg border p-5" key={item.name}>
              <a
                className="font-medium underline-offset-4 hover:underline"
                href={`/components/${category}/${item.name}`}
              >
                {item.title}
              </a>
              <p className="mt-2 text-sm text-muted-foreground">
                {item.description}
              </p>
              <a
                className="mt-4 inline-block text-sm underline"
                href={registryItemUrl(item)}
              >
                View install payload
              </a>
            </li>
          ))}
        </ul>
      </>
    )
  }

  const components = CATALOGUE_COMPONENTS.filter(
    (component) => component.category === match.id
  )
  const publishedItems = (await getPublishedDesignSystemItems()).filter(
    (item) =>
      item.type === "registry:ui" && getDesignSystemCategory(item) === category
  )

  return (
    <>
      {/* Hero — left-aligned, category-specific copy. */}
      <header className="border-b border-border px-6 py-16 lg:px-10 lg:py-20">
        <div className="flex flex-col gap-3">
          <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
            {match.name}
          </p>
          <h1 className="text-heading-40 font-medium tracking-tight text-balance">
            {match.name}.
          </h1>
          <p className="max-w-2xl text-copy-18 leading-7 text-balance text-pretty text-muted-foreground [&:not(:first-child)]:mt-0">
            {match.description}
          </p>
        </div>
      </header>

      <ComponentCategoryBrowserClient
        category={match}
        components={components}
      />
      {publishedItems.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-6 py-10 lg:px-10">
          <h2 className="mb-4 text-heading-32 font-medium">
            Published registry components
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {publishedItems.map((item) => (
              <li className="rounded-lg border p-5" key={item.name}>
                <a
                  className="font-medium underline-offset-4 hover:underline"
                  href={`/components/${category}/${item.name}`}
                >
                  {item.title}
                </a>
                <p className="mt-2 text-sm text-muted-foreground">
                  {item.description}
                </p>
                <a
                  className="mt-4 inline-block text-sm underline"
                  href={registryItemUrl(item)}
                >
                  View install payload
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
