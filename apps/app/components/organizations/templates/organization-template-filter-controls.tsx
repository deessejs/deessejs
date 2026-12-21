import { InputGroup, InputGroupAddon, InputGroupInput } from "@workspace/ui/components/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select"
import { ArrowDownUpIcon, SearchIcon } from "lucide-react"
import { type TemplateFilters, type TemplateSort, type TemplateStatusFilter } from "@/components/organizations/templates/template-table-model"
import { formatCategory, formatLabel } from "@/components/organizations/templates/template-table-format"
import { statusLabels } from "@/components/organizations/templates/template-filter-labels"

export function TemplateSearchFilter({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  return (
    <InputGroup className="min-w-0 flex-1">
      <InputGroupAddon>
        <SearchIcon aria-hidden />
      </InputGroupAddon>
      <InputGroupInput
        aria-label="Search organization templates"
        placeholder="Search name, slug, repository, owner, or label"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </InputGroup>
  )
}

export function StatusFilter({
  value,
  options,
  onChange,
}: {
  value: TemplateFilters["status"]
  options: TemplateStatusFilter[]
  onChange: (value: TemplateFilters["status"]) => void
}) {
  return (
    <Select
      value={value}
      onValueChange={(nextValue) =>
        onChange((nextValue ?? "all") as TemplateFilters["status"])
      }
    >
      <SelectTrigger
        className="w-full sm:w-48"
        aria-label="Filter by publication status"
      >
        <SelectValue placeholder="Any status" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Any status</SelectItem>
        {options.map((status) => (
          <SelectItem key={status} value={status}>
            {statusLabels[status]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function CategoryFilter({
  value,
  options,
  onChange,
}: {
  value: string
  options: string[]
  onChange: (value: string) => void
}) {
  return (
    <Select
      value={value}
      onValueChange={(nextValue) => onChange(nextValue ?? "all")}
    >
      <SelectTrigger className="w-full sm:w-40" aria-label="Filter by category">
        <SelectValue placeholder="All categories" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All categories</SelectItem>
        {options.map((category) => (
          <SelectItem key={category} value={category}>
            {formatCategory(category)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function LabelFilter({
  value,
  options,
  onChange,
}: {
  value: string
  options: string[]
  onChange: (value: string) => void
}) {
  return (
    <Select
      value={value}
      onValueChange={(nextValue) => onChange(nextValue ?? "all")}
    >
      <SelectTrigger className="w-full sm:w-40" aria-label="Filter by label">
        <SelectValue placeholder="All labels" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All labels</SelectItem>
        {options.map((label) => (
          <SelectItem key={label} value={label}>
            {formatLabel(label)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function SourceFilter({
  value,
  hasGitHubSource,
  hasManagedSource,
  onChange,
}: {
  value: TemplateFilters["source"]
  hasGitHubSource: boolean
  hasManagedSource: boolean
  onChange: (value: TemplateFilters["source"]) => void
}) {
  return (
    <Select
      value={value}
      onValueChange={(nextValue) =>
        onChange((nextValue ?? "all") as TemplateFilters["source"])
      }
    >
      <SelectTrigger className="w-full sm:w-36" aria-label="Filter by source">
        <SelectValue placeholder="All sources" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All sources</SelectItem>
        {hasGitHubSource ? (
          <SelectItem value="github">GitHub</SelectItem>
        ) : null}
        {hasManagedSource ? (
          <SelectItem value="managed">Managed</SelectItem>
        ) : null}
      </SelectContent>
    </Select>
  )
}

export function SortFilter({
  value,
  onChange,
}: {
  value: TemplateSort
  onChange: (value: TemplateSort) => void
}) {
  return (
    <Select
      value={value}
      onValueChange={(nextValue) =>
        onChange((nextValue ?? "name-asc") as TemplateSort)
      }
    >
      <SelectTrigger className="w-full sm:w-44" aria-label="Sort templates">
        <ArrowDownUpIcon aria-hidden />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="name-asc">Name, A to Z</SelectItem>
        <SelectItem value="name-desc">Name, Z to A</SelectItem>
        <SelectItem value="stars-desc">Most stars</SelectItem>
        <SelectItem value="stars-asc">Fewest stars</SelectItem>
        <SelectItem value="fetched-desc">Recently fetched</SelectItem>
        <SelectItem value="fetched-asc">Oldest fetch</SelectItem>
      </SelectContent>
    </Select>
  )
}
