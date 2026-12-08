import type { Metadata } from "next"
import { notFound } from "next/navigation"

import {
  SECTION_CATEGORIES,
  SECTION_CATEGORY_ORDER,
  getSectionCategory,
} from "@/components/catalog/sections/categories"
import { SECTION_CATALOGUE } from "@/components/catalog/sections/catalogue"
import { SectionsCategoryBrowserClient } from "@/components/catalog/sections/category-browser"
import {
  getPublishedDesignSystemItems,
  getDesignSystemCategory,
  registryItemUrl,
} from "@/lib/published-design-system"

export const dynamic = "force-dynamic"

type Params = { category: string }

export function generateStaticParams(): Array<Params> {
  return SECTION_CATEGORY_ORDER.map((slug) => ({ category: slug }))
}

export function generateMetadata({
  params,
}: {
  params: Promise<Params>
}): Promise<Metadata> {
  return params.then(({ category }) => {
    const match = getSectionCategory(category)
    if (!match) {
      return { title: "Category not found" }
    }
    return {
      title: `${match.name} — Sections`,
      description: match.description,
    }
  })
}

/**
 * /sections/[category]
 *
 * Dynamic route — single file catches every category slug. Static
 * params are pre-rendered at build time from `SECTION_CATEGORY_ORDER`.
 *
 * Unknown slugs hit `notFound()` so a typo'd URL returns 404
 * instead of a placeholder page.
 *
 * Pre-refactor: the body was split across `SectionsCategoryPage`
 * and `SectionsCategoryBrowser`. Both have been folded into
 * `<SectionsCategoryBrowserClient>`.
 */
export default async function SectionsCategoryRoute({
  params,
}: {
  params: Promise<Params>
}) {
  const { category } = await params
  const match = getSectionCategory(category)
  if (!match) {
    const items = (await getPublishedDesignSystemItems()).filter(
      (item) =>
        item.type === "registry:block" &&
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
            Published Sections in this category.
          </p>
        </header>
        <ul className="mx-auto grid max-w-7xl gap-4 px-6 py-10 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li className="rounded-lg border p-5" key={item.name}>
              <a
                className="font-medium underline-offset-4 hover:underline"
                href={`/sections/${category}/${item.name}`}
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

  const publishedItems = (await getPublishedDesignSystemItems()).filter(
    (item) =>
      item.type === "registry:block" &&
      getDesignSystemCategory(item) === category
  )

  return (
    <>
      <SectionsCategoryBrowserClient
        sections={SECTION_CATALOGUE}
        categories={SECTION_CATEGORIES}
        pinnedCategory={match.id}
      />
      {publishedItems.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-6 py-10 lg:px-10">
          <h2 className="mb-4 text-heading-32 font-medium">
            Published registry Sections
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {publishedItems.map((item) => (
              <li className="rounded-lg border p-5" key={item.name}>
                <a
                  className="font-medium underline-offset-4 hover:underline"
                  href={`/sections/${category}/${item.name}`}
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
