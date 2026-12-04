import Link from "next/link"
import { connection } from "next/server"
import type { Metadata } from "next"

import { getCommunityTemplateCatalog, getPlatformTemplateCatalog } from "@/lib/template-catalog-cache"
import { filterTemplates, resolveTemplateFilter } from "@/lib/template-filters"
import { CategorySidebar } from "@/components/templates/category-sidebar"
import { SearchableTemplateGrid } from "@/components/templates/search-bar"
import {
  TemplateSubmissionLink,
  TemplatesEmptyState,
  TemplatesPageCallToAction,
  TemplatesPageHeader,
} from "@/components/templates/templates-page-sections"

export const metadata: Metadata = {
  title: "Templates",
  description:
    "Production-ready starters shipped by DeesseJS. Browse the catalog and install with one command.",
}

/** Request-time catalogue reads preserve the persistent cache and error boundary. */
const TemplatesIndexPage = async ({
  searchParams,
}: {
  searchParams: Promise<{
    type?: string | string[]
    framework?: string | string[]
  }>
}) => {
  await connection()

  const [result, communityResult] = await Promise.all([
    getPlatformTemplateCatalog(),
    getCommunityTemplateCatalog(),
  ])
  const templates = [...result.templates, ...communityResult.templates]

  if (templates.length === 0) {
    return (
      <>
        <TemplatesPageHeader />
        <TemplatesEmptyState />
      </>
    )
  }

  const params = await searchParams
  const filter = resolveTemplateFilter({
    type: params.type,
    framework: params.framework,
  })
  const visibleTemplates = filterTemplates(templates, filter)

  return (
    <>
      <TemplatesPageHeader />
      <div className="border-b border-border">
        <div className="grid grid-cols-1 divide-y divide-border border-border lg:grid-cols-[18rem_minmax(0,1fr)] lg:divide-x lg:divide-y-0">
          <aside className="p-6 md:p-8 lg:p-10">
            <CategorySidebar
              templates={templates}
              activeTypes={filter.activeTypes}
              activeFrameworks={filter.activeFrameworks}
            />
          </aside>
          <div className="flex min-w-0 flex-col">
            {visibleTemplates.length === 0 ? (
              <div className="text-copy-16 text-muted-foreground">
                No templates in this filter yet.
              </div>
            ) : (
              <>
                <SearchableTemplateGrid
                  templates={visibleTemplates}
                  categoryLabel="the current filter"
                />
                <TemplateSubmissionLink />
              </>
            )}
          </div>
        </div>
      </div>
      <TemplatesPageCallToAction />
    </>
  )
}

export default TemplatesIndexPage
