import { Button } from "@workspace/ui/components/button"
import { XIcon } from "lucide-react"
import { type TemplateFilters } from "@/components/organizations/templates/template-table-model"
import { formatCategory, formatLabel } from "@/components/organizations/templates/template-table-format"
import { statusLabels } from "@/components/organizations/templates/template-filter-labels"
import type { TemplateFilterChange } from "@/components/organizations/templates/organization-templates-table"

export function ActiveFilterSummary({
  filters,
  filteredCount,
  totalCount,
  activeFilterCount,
  onFilterChange,
  onClearFilters,
}: {
  filters: TemplateFilters
  filteredCount: number
  totalCount: number
  activeFilterCount: number
  onFilterChange: TemplateFilterChange
  onClearFilters: () => void
}) {
  return (
    <div className="flex min-h-8 flex-wrap items-center gap-2">
      <p className="mr-auto text-sm text-muted-foreground" aria-live="polite">
        Showing{" "}
        <span className="font-medium text-foreground">{filteredCount}</span> of{" "}
        <span className="font-medium text-foreground">{totalCount}</span>{" "}
        templates
      </p>
      <ActiveFilter
        label={filters.query.trim() ? `Search: ${filters.query.trim()}` : null}
        onRemove={() => onFilterChange("query", "")}
      />
      <ActiveFilter
        label={
          filters.category !== "all"
            ? `Category: ${formatCategory(filters.category)}`
            : null
        }
        onRemove={() => onFilterChange("category", "all")}
      />
      <ActiveFilter
        label={
          filters.label !== "all"
            ? `Label: ${formatLabel(filters.label)}`
            : null
        }
        onRemove={() => onFilterChange("label", "all")}
      />
      <ActiveFilter
        label={
          filters.status !== "all"
            ? `Status: ${statusLabels[filters.status]}`
            : null
        }
        onRemove={() => onFilterChange("status", "all")}
      />
      <ActiveFilter
        label={
          filters.source !== "all"
            ? `Source: ${filters.source === "github" ? "GitHub" : "Managed"}`
            : null
        }
        onRemove={() => onFilterChange("source", "all")}
      />
      {activeFilterCount > 0 ? (
        <Button variant="ghost" size="sm" onClick={onClearFilters}>
          <XIcon aria-hidden />
          Clear filters
        </Button>
      ) : null}
    </div>
  )
}

function ActiveFilter({
  label,
  onRemove,
}: {
  label: string | null
  onRemove: () => void
}) {
  if (!label) return null
  return (
    <Button
      variant="outline"
      size="sm"
      className="h-7 max-w-full gap-1.5 rounded-full px-2 text-xs"
      onClick={onRemove}
      aria-label={`Remove filter: ${label}`}
    >
      <span className="truncate">{label}</span>
      <XIcon className="size-3 shrink-0" aria-hidden />
    </Button>
  )
}
