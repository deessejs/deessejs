import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Image from "next/image"

import { CatalogPreviewTabs } from "@/components/catalog/catalog-preview-tabs"
import { ComponentPreview } from "@/components/catalog/components/preview"
import {
  getAllComponentParams,
  getComponent,
} from "@/components/catalog/components/catalogue"
import { getCategory } from "@/components/catalog/components/categories"
import { getComponentSnippet } from "@/components/catalog/components/snippets"
import {
  getPublishedDesignSystemItem,
  getDesignSystemCategory,
  registryItemUrl,
} from "@/lib/published-design-system"

export const dynamic = "force-dynamic"

const COMPONENTS_REPO_URL =
  "https://github.com/deessejs/deessejs/tree/main/packages/ui/src/components"

/**
 * /components/[category]/[component]
 *
 * Dynamic catch-all for the leaf of the components tree. Pre-renders
 * every known `(category, component)` pair from the catalogue; a
 * pair that does not exist returns 404.
 *
 * The category is validated against the component: a typo'd
 * `/components/forms/buttom` (wrong category for the slug) also
 * returns 404 rather than rendering the wrong page.
 *
 * Pre-refactor: this route delegated to `ComponentLeafHero` and
 * `ComponentPreviewTabs`. Both have been inlined here — the hero
 * markup is small enough to write directly, and `ComponentPreviewTabs`
 * was a one-line wrapper around `CatalogPreviewTabs` that resolved
 * the snippet and the repo URL.
 */
type Params = { category: string; component: string }

export function generateStaticParams(): Array<Params> {
  return getAllComponentParams()
}

export function generateMetadata({
  params,
}: {
  params: Promise<Params>
}): Promise<Metadata> {
  return params.then(({ component }) => {
    const match = getComponent(component)
    if (!match) return { title: "Component not found" }
    return {
      title: `${match.name} — Components`,
      description: match.description,
    }
  })
}

export default async function ComponentRoute({
  params,
}: {
  params: Promise<Params>
}) {
  const { category, component } = await params
  const match = getComponent(component)
  if (!match) {
    const item = await getPublishedDesignSystemItem("component", component)
    if (!item || getDesignSystemCategory(item) !== category) notFound()
    const installUrl = registryItemUrl(item)
    return (
      <>
        <header className="border-b border-border px-6 py-16 lg:px-10">
          <p className="text-label-13 text-muted-foreground uppercase">
            {category}
          </p>
          <h1 className="mt-3 text-heading-40 font-medium">{item.title}</h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            {item.description}
          </p>
        </header>
        <section className="mx-auto max-w-7xl px-6 py-10">
          {item.previewImageUrl && <Image src={item.previewImageUrl} alt={`Static preview of ${item.title}`} width={1200} height={675} unoptimized className="mb-8 h-auto w-full rounded-lg border" />}
          <p className="mb-3 text-sm">
            Install this published registry item in a shadcn project:
          </p>
          <pre className="overflow-x-auto rounded-lg border bg-muted p-4 text-sm">
            <code>{`pnpm dlx shadcn@latest add ${installUrl}`}</code>
          </pre>
          <a className="mt-3 inline-block text-sm underline" href={installUrl}>
            Open registry JSON payload
          </a>
          <pre className="mt-6 overflow-x-auto rounded-lg border bg-muted p-5 text-sm">
            <code>
              {item.files
                .map((file) => `// ${file.path}\n${file.content}`)
                .join("\n")}
            </code>
          </pre>
        </section>
      </>
    )
  }
  // Either the slug is unknown, or the (category, component) pair
  // does not match the catalogue. Both → 404.
  if (!match || match.category !== category) notFound()
  const categoryMatch = getCategory(category)
  if (!categoryMatch) notFound()

  return (
    <>
      <header className="border-b border-border px-6 py-16 lg:px-10 lg:py-20">
        <div className="flex flex-col gap-3">
          <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
            {categoryMatch.name}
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
        aria-label={`${match.name} preview`}
        className="px-6 py-12 lg:px-10"
      >
        <CatalogPreviewTabs
          slug={match.slug}
          itemName={match.name}
          itemKind="component"
          sourceRepoUrl={COMPONENTS_REPO_URL}
          snippet={getComponentSnippet(match.slug)}
          preview={<ComponentPreview slug={match.slug} />}
        />
      </section>
    </>
  )
}
