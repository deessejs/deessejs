import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"

import {
  getPublishedDesignSystemItems,
  getDesignSystemCategory,
  registryItemUrl,
} from "@/lib/published-design-system"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Components",
  description:
    "Browse and install Components currently published in the DeesseJS registry.",
}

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
            Browse and install the currently published Component registry.
          </p>
        </div>
      </header>

      <section
        className="mx-auto w-full max-w-7xl px-6 py-10 lg:px-10"
        aria-label="Published Components"
      >
        <h2 className="mb-5 text-heading-32 font-medium">
          Published Components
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
        {dynamicItems.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {dynamicItems.map((item) => (
              <li className="rounded-lg border p-5" key={item.name}>
                <p className="mb-2 text-xs text-muted-foreground">
                  <Link
                    href={`/components/${getDesignSystemCategory(item)}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {getDesignSystemCategory(item)}
                  </Link>
                </p>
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
        ) : (
          <p className="text-sm text-muted-foreground">
            No published Components match this search. Drafts remain private.
          </p>
        )}
      </section>
    </>
  )
}
