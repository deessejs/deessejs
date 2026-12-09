import type { Metadata } from "next"
import { notFound } from "next/navigation"

import {
  SECTION_CATEGORY_ORDER,
  getSectionCategory,
} from "@/components/catalog/sections/categories"
import { PublishedDesignSystemCards } from "@/components/catalog/published-design-system"
import {
  getPublishedDesignSystemItems,
  getDesignSystemCategory,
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
 * Known legacy category URLs remain routable. Published registry entries are
 * the only items shown in category lists; old item detail URLs are handled by
 * the sibling detail route's compatibility branch.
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
        <PublishedDesignSystemCards items={items} />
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
      <section
        className="mx-auto w-full max-w-7xl px-6 py-10 lg:px-10"
        aria-label={`Published Sections in ${match.name}`}
      >
        {publishedItems.length > 0 ? (
          <PublishedDesignSystemCards items={publishedItems} />
        ) : (
          <p className="text-sm text-muted-foreground">
            No Sections are currently published in this category. Existing
            Section detail URLs remain available.
          </p>
        )}
      </section>
    </>
  )
}
