"use client"

import { useDeferredValue, useId, useMemo, useState } from "react"
import { Search, X } from "lucide-react"

import { Input } from "@workspace/ui/components/input"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import {
  searchTemplates,
  splitTemplatesByImage,
  type CatalogTemplate as Template,
} from "@/lib/templates/catalog"
import { TemplateGrid } from "@/components/templates/template-grid"

export type SearchableTemplateGridProps = {
  templates: Template[]
  /**
   * Active category for the empty-state copy. When a search query
   * yields no matches, the message mentions the active category so
   * users know what they were looking at.
   */
  categoryLabel: string
  className?: string
}

/**
 * Wraps `TemplateGrid` with a live-search input. The query is
 * applied client-side against `name` and `description` (case
 * insensitive). Filtered matches render in the same grid as
 * the server-rendered version.
 *
 * `useDeferredValue` keeps the input responsive on slow renders —
 * typing stays snappy even when the filtered list re-renders.
 */
export const SearchableTemplateGrid = ({
  templates,
  categoryLabel,
  className,
}: SearchableTemplateGridProps) => {
  const inputId = useId()
  const [query, setQuery] = useState("")
  const deferred = useDeferredValue(query)
  const normalized = deferred.trim().toLowerCase()

  const filtered = useMemo(() => {
    return searchTemplates(templates, normalized)
  }, [templates, normalized])
  const { withImage, withoutImage } = useMemo(
    () => splitTemplatesByImage(filtered),
    [filtered]
  )

  return (
    <div className={cn("flex flex-col", className)}>
      <div className="border-b border-border p-4">
        <div className="relative">
          <Search
            aria-hidden
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={inputId}
            type="search"
            data-testid="templates-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search templates…"
            aria-label={`Search templates in ${categoryLabel}`}
            className="pr-10 pl-9"
          />
          {query.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-1 size-7 -translate-y-1/2"
            >
              <X className="size-4" />
            </Button>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-copy-16 text-muted-foreground">
          No templates match{" "}
          <span className="text-copy-14-mono">&quot;{deferred}&quot;</span> in{" "}
          {categoryLabel}.
        </p>
      ) : (
        <>
          {withImage.length > 0 ? <TemplateGrid templates={withImage} /> : null}
          {withoutImage.length > 0 ? (
            <TemplateGrid
              templates={withoutImage}
              data-testid="templates-grid-imageless"
            />
          ) : null}
        </>
      )}
    </div>
  )
}
