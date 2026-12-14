import Link from "next/link"

import { TemplateCard } from "@/components/templates/template-card"
import {
  splitTemplatesByImage,
  type CatalogTemplate,
} from "@/lib/templates/catalog"
import { getPlatformTemplateCatalog } from "@/lib/template-catalog-cache"

const FEATURED_TEMPLATE_SLUGS = [
  "saas-starter",
  "electron-starter",
  "docs-starter",
  "eve-starter",
]

async function getFeaturedTemplates(): Promise<CatalogTemplate[]> {
  try {
    const result = await getPlatformTemplateCatalog()
    const templates = result.templates ?? []
    const featured = FEATURED_TEMPLATE_SLUGS.flatMap((slug) => {
      const match = templates.find((template) => template.slug === slug)
      return match ? [match] : []
    })
    return [
      ...featured,
      ...templates.filter(
        (template) =>
          !FEATURED_TEMPLATE_SLUGS.includes(template.slug) &&
          !featured.some((item) => item.slug === template.slug)
      ),
    ].slice(0, 4)
  } catch (error) {
    if (process.env.NEXT_PHASE === "phase-production-build") return []
    throw error
  }
}

export async function TemplateShowcase() {
  const templates = await getFeaturedTemplates()
  const { withImage, withoutImage } = splitTemplatesByImage(templates)

  const renderGrid = (rows: CatalogTemplate[], testId: string) =>
    rows.length > 0 ? (
      <ul
        data-testid={testId}
        className="-mr-px -mb-px grid list-none auto-rows-fr grid-cols-1 border-t border-l border-border p-0 sm:grid-cols-2 lg:grid-cols-4"
      >
        {rows.map((template) => (
          <li
            key={template.slug}
            className="flex min-w-0 border-r border-b border-border"
          >
            <TemplateCard template={template} />
          </li>
        ))}
      </ul>
    ) : null

  return (
    <section
      className="border-b border-border px-6 py-10 md:px-10 lg:px-14"
      aria-labelledby="enterprise-templates-title"
    >
      <div className="mb-6">
        <h2
          id="enterprise-templates-title"
          className="text-heading-24 tracking-tight [&:not(:first-child)]:mt-0"
        >
          Start from a product, not a blank page.
        </h2>
        <p className="mt-2 text-copy-14 text-muted-foreground">
          A few ready-to-adapt foundations to help you picture what comes next.
        </p>
      </div>
      {templates.length > 0 ? (
        <>
          {renderGrid(withImage, "enterprise-template-grid")}
          {renderGrid(withoutImage, "enterprise-template-grid-imageless")}
        </>
      ) : (
        <Link
          href="/templates"
          className="text-copy-14 text-foreground underline underline-offset-4"
        >
          Browse all templates
        </Link>
      )}
    </section>
  )
}
