import type { Metadata } from "next"
import { notFound } from "next/navigation"

import {
  CATEGORY_ORDER,
  getCategory,
} from "@/components/catalog/components/categories"
import { PublishedDesignSystemCards } from "@/components/catalog/published-design-system"
import {
  getPublishedDesignSystemItems,
  getDesignSystemCategory,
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
 * Known legacy category URLs remain routable. Published registry entries are
 * the only items shown in category lists; old item detail URLs are handled by
 * the compatibility branch in the sibling detail route.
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
        <PublishedDesignSystemCards items={items} />
      </>
    )
  }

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

      <section
        className="mx-auto w-full max-w-7xl px-6 py-10 lg:px-10"
        aria-label={`Published Components in ${match.name}`}
      >
        {publishedItems.length > 0 ? (
          <PublishedDesignSystemCards items={publishedItems} />
        ) : (
          <p className="text-sm text-muted-foreground">
            No Components are currently published in this category. Existing
            Component detail URLs remain available.
          </p>
        )}
      </section>
    </>
  )
}
