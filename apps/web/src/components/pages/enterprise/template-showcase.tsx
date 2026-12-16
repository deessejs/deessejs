import Link from "next/link"

import { TemplateCard } from "@/components/templates/template-card"
import { type CatalogTemplate } from "@/lib/templates/catalog"
import { splitTemplatesByImage } from "@/lib/templates/catalog"

export function TemplateShowcase({
  templates,
}: {
  templates: CatalogTemplate[]
}) {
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
