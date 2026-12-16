import type { CatalogTemplate as Template } from "@/lib/templates/catalog"
import {
  CATEGORY_LABELS,
  CATEGORY_SLUGS,
  FRAMEWORK_LABELS,
  FRAMEWORK_SLUGS,
  type CategorySlug,
  type FrameworkSlug,
} from "@workspace/core/templates/labels"
import { cn } from "@workspace/ui/lib/utils"
import { CategoryFilterGroup } from "@/components/templates/category-filter-group"

/**
 * Sidebar shown on /templates with two multi-select filter
 * groups: Type (?type=) and Framework (?framework=). Mirrors the
 * Vercel `/templates` shape where each group is an
 * independent filter and the URL preserves both.
 *
 * Category and framework slug→label maps are imported from
 * `@workspace/core/templates/labels` (the canonical source). This
 * module owns the filter-UI shape; the data lives next to the
 * registry entries in `packages/api/src/templates.ts` so adding a
 * new template slug flows into the sidebar without manual sync.
 */

const CATEGORIES = CATEGORY_SLUGS.map((slug) => ({
  slug,
  label: CATEGORY_LABELS[slug],
})) satisfies ReadonlyArray<{ slug: CategorySlug; label: string }>

const FRAMEWORKS = FRAMEWORK_SLUGS.map((slug) => ({
  slug,
  label: FRAMEWORK_LABELS[slug],
})) satisfies ReadonlyArray<{ slug: FrameworkSlug; label: string }>

export type CategorySidebarProps = {
  templates: Template[]
  activeTypes: ReadonlyArray<string>
  activeFrameworks: ReadonlyArray<string>
  className?: string
}

/**
 * Build a `/templates?<key>=A&<key>=B` URL toggling `target`
 * in/out of `current` for the given query key. The "clear all
 * filters" link passes `null` for target and returns `/templates`
 * with both keys dropped.
 *
 * Multi-value handling follows the Vercel convention — each value
 * is its own query key (not `?type=a,b`), which Next.js parses
 * as `string[]` on the server.
 */
export const CategorySidebar = ({
  templates,
  activeTypes,
  activeFrameworks,
  className,
}: CategorySidebarProps) => {
  // Hide framework entries that no template carries.
  const visibleFrameworks = FRAMEWORKS.filter(({ slug }) =>
    templates.some((t) => t.labels.includes(slug))
  )
  const totalShown = templates.length
  return (
    <aside
      className={cn("w-full lg:sticky lg:top-20 lg:self-start", className)}
    >
      <div className="flex flex-col gap-6">
        <CategoryFilterGroup
          title="Type"
          entries={CATEGORIES}
          activeValues={activeTypes}
          otherActiveValues={activeFrameworks}
          paramKey="type"
          otherKey="framework"
          data-testid="templates-sidebar-type"
          countFor={(slug) =>
            templates.filter((t) => t.category === slug).length
          }
        />
        <CategoryFilterGroup
          title="Framework"
          entries={visibleFrameworks}
          activeValues={activeFrameworks}
          otherActiveValues={activeTypes}
          paramKey="framework"
          otherKey="type"
          data-testid="templates-sidebar-framework"
          countFor={(slug) =>
            templates.filter((t) => t.labels.includes(slug)).length
          }
        />
        <p
          data-testid="templates-sidebar-count"
          className="text-copy-13 text-muted-foreground/70"
        >
          {totalShown} template{totalShown === 1 ? "" : "s"} in catalog
        </p>
      </div>
    </aside>
  )
}
