import type { Metadata } from "next"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"

import { PublishedDesignSystemIndexCards } from "@/components/catalog/published-design-system"
import { getPublishedDesignSystemItems } from "@/lib/published-design-system"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Sections",
  description:
    "Browse and install Sections currently published in the DeesseJS registry.",
}

export default async function SectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const query = (await searchParams).q?.trim().toLowerCase() ?? ""
  const publishedItems = (await getPublishedDesignSystemItems()).filter(
    (item) => item.type === "registry:block"
  )
  const dynamicItems = publishedItems.filter((item) =>
    `${item.title} ${item.description} ${item.name} ${item.categories.join(" ")}`
      .toLowerCase()
      .includes(query)
  )
  return (
    <>
      {/* Hero */}
      <header className="relative overflow-hidden border-b border-border">
        <div className="relative z-10 flex flex-col items-center gap-3 px-6 py-16 text-center sm:py-20 lg:py-24">
          <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
            Sections
          </p>
          <h1 className="text-heading-40 font-medium tracking-tight text-balance sm:text-heading-48 lg:text-heading-56">
            Marketing sections, ready to drop in.
          </h1>
          <p className="max-w-2xl text-copy-18 leading-7 text-balance text-pretty text-muted-foreground [&:not(:first-child)]:mt-0">
            Browse and install the currently published Section registry.
          </p>
        </div>
      </header>

      <section
        className="mx-auto w-full max-w-7xl px-6 py-10 lg:px-10"
        aria-label="Published Sections"
      >
        <h2 className="mb-5 text-heading-32 font-medium">Published Sections</h2>
        <form action="/sections" className="mb-5 flex gap-2">
          <label className="sr-only" htmlFor="section-search">
            Search published Sections
          </label>
          <Input
            id="section-search"
            name="q"
            defaultValue={query}
            className="min-w-0 flex-1"
            placeholder="Search published Sections"
          />
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
        {dynamicItems.length ? (
          <PublishedDesignSystemIndexCards items={dynamicItems} />
        ) : (
          <p className="text-sm text-muted-foreground">
            No published Sections match this search. Drafts remain private.
          </p>
        )}
      </section>
    </>
  )
}
