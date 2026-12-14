import {
  type TemplateFilters,
  type TemplateStatusFilter,
} from "@/components/organizations/templates/template-table-model"

export function OrganizationTemplatesTableFilters({
  filters,
  categories,
  labels,
  statuses,
  hasGitHubSource,
  hasManagedSource,
  filteredCount,
  totalCount,
  activeFilterCount,
  onFilterChange,
  onClearFilters,
}: {
  filters: TemplateFilters
  categories: string[]
  labels: string[]
  statuses: TemplateStatusFilter[]
  hasGitHubSource: boolean
  hasManagedSource: boolean
  filteredCount: number
  totalCount: number
  activeFilterCount: number
  onFilterChange: TemplateFilterChange
  onClearFilters: () => void
}) {
  return (
    <section
      aria-label="Filter organization templates"
      className="flex flex-col gap-3"
    >
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <TemplateSearchFilter
          value={filters.query}
          onChange={(value) => onFilterChange("query", value)}
        />
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <StatusFilter
            value={filters.status}
            options={statuses}
            onChange={(value) => onFilterChange("status", value)}
          />
          <CategoryFilter
            value={filters.category}
            options={categories}
            onChange={(value) => onFilterChange("category", value)}
          />
          <LabelFilter
            value={filters.label}
            options={labels}
            onChange={(value) => onFilterChange("label", value)}
          />
          <SourceFilter
            value={filters.source}
            hasGitHubSource={hasGitHubSource}
            hasManagedSource={hasManagedSource}
            onChange={(value) => onFilterChange("source", value)}
          />
          <SortFilter
            value={filters.sort}
            onChange={(value) => onFilterChange("sort", value)}
          />
        </div>
      </div>
      <ActiveFilterSummary
        filters={filters}
        filteredCount={filteredCount}
        totalCount={totalCount}
        activeFilterCount={activeFilterCount}
        onFilterChange={onFilterChange}
        onClearFilters={onClearFilters}
      />
    </section>
  )
}

import { TemplateSearchFilter, StatusFilter, CategoryFilter, LabelFilter, SourceFilter, SortFilter } from "@/components/organizations/templates/organization-template-filter-controls"
import { ActiveFilterSummary } from "@/components/organizations/templates/organization-template-filter-summary"
import type { TemplateFilterChange } from "@/components/organizations/templates/organization-templates-table"
