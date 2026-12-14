"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import { Button } from "@workspace/ui/components/button"
import { XIcon } from "lucide-react"
import { useOrganization } from "@/hooks/workspace/use-organization"
import { useOrganizationTemplateCatalogActions } from "@/hooks/organizations/use-organization-template-catalog-actions"
import { ConfirmManagedDraftDeletionDialog } from "@/components/templates/confirm-managed-draft-deletion-dialog"
import { OrganizationTemplateUnpublishDialog } from "@/components/organizations/templates/organization-template-unpublish-dialog"
import { RequestTemplatePublicationDialog } from "@/components/organizations/templates/request-template-publication-dialog"
import {
  filterAndSortTemplates,
  getTemplateStatuses,
  type OrganizationTemplate,
  type TemplateFilters,
} from "@/components/organizations/templates/template-table-model"
import { OrganizationTemplatesTableFilters } from "@/components/organizations/templates/organization-templates-table-filters"
import { OrganizationTemplatesTableResults } from "@/components/organizations/templates/organization-templates-table-results"

export type TemplateFilterChange = <K extends keyof TemplateFilters>(
  key: K,
  value: TemplateFilters[K]
) => void

export function OrganizationTemplatesTable({
  templates,
}: {
  templates: OrganizationTemplate[]
}) {
  const { name, role } = useOrganization()
  const canManage = hasManagingRole(role)
  const router = useRouter()
  const actions = useOrganizationTemplateCatalogActions()
  const [filters, setFilters] = useState<TemplateFilters>({
    query: "",
    category: "all",
    label: "all",
    status: "all",
    source: "all",
    sort: "name-asc",
  })
  const filteredTemplates = filterAndSortTemplates(templates, filters)
  const categories = uniqueSorted(
    templates.map((template) => template.category)
  )
  const labels = uniqueSorted(templates.flatMap((template) => template.labels))
  const statuses = [...new Set(templates.flatMap(getTemplateStatuses))]
  const activeFilterCount = countActiveFilters(filters)
  const setFilter = <K extends keyof TemplateFilters>(
    key: K,
    value: TemplateFilters[K]
  ) => setFilters((current) => ({ ...current, [key]: value }))
  const clearFilters = () =>
    setFilters((current) => ({
      ...current,
      query: "",
      category: "all",
      label: "all",
      status: "all",
      source: "all",
    }))

  return (
    <div className="flex flex-col gap-4">
      {actions.actionError ? (
        <p className="text-sm text-destructive" role="alert">
          {actions.actionError}
        </p>
      ) : null}
      <OrganizationTemplatesTableFilters
        filters={filters}
        categories={categories}
        labels={labels}
        statuses={statuses}
        hasGitHubSource={templates.some(
          (template) => template.sourceType === "github"
        )}
        hasManagedSource={templates.some(
          (template) => template.sourceType === "managed"
        )}
        filteredCount={filteredTemplates.length}
        totalCount={templates.length}
        activeFilterCount={activeFilterCount}
        onFilterChange={setFilter}
        onClearFilters={clearFilters}
      />
      {filteredTemplates.length === 0 ? (
        <section
          className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-14 text-center"
          role="status"
        >
          <h3 className="font-medium">No templates match these filters</h3>
          <p className="max-w-md text-sm text-muted-foreground">
            Try a different search or remove a filter to see more templates.
          </p>
          <Button variant="outline" onClick={clearFilters}>
            <XIcon aria-hidden />
            Clear filters
          </Button>
        </section>
      ) : (
        <OrganizationTemplatesTableResults
          templates={filteredTemplates}
          organizationName={name}
          canManage={canManage}
          onRequestPublication={actions.requestPublication}
          onWithdrawPublication={(id) => void actions.withdrawPublication(id)}
          onDeleteTemplate={actions.requestDraftDeletion}
          onUnpublishPublication={actions.setUnpublishTemplate}
        />
      )}
      {canManage && actions.selectedTemplate ? (
        <RequestTemplatePublicationDialog
          open={actions.publicationOpen}
          onOpenChange={actions.setPublicationOpen}
          organizationSlug={actions.slug}
          template={actions.selectedTemplate}
          onSubmitted={() => router.refresh()}
        />
      ) : null}
      <OrganizationTemplateUnpublishDialog
        template={actions.unpublishTemplate}
        error={actions.actionError}
        submitting={actions.unpublishSubmitting}
        onOpenChange={(open) => {
          if (!open && !actions.unpublishSubmitting)
            actions.setUnpublishTemplate(null)
        }}
        onSubmit={() => void actions.unpublish()}
      />
      <ConfirmManagedDraftDeletionDialog
        open={actions.draftToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !actions.deleteSubmitting) actions.setDraftToDelete(null)
        }}
        templateName={actions.draftToDelete?.name ?? null}
        mode={actions.deleteMode}
        submitting={actions.deleteSubmitting}
        error={actions.deleteError}
        onConfirm={actions.permanentlyDeleteDraft}
      />
    </div>
  )
}

function uniqueSorted(values: string[]) {
  return [...new Set(values)].sort((left, right) => left.localeCompare(right))
}

function countActiveFilters(filters: TemplateFilters) {
  return [
    filters.query.trim().length > 0,
    filters.category !== "all",
    filters.label !== "all",
    filters.status !== "all",
    filters.source !== "all",
  ].filter(Boolean).length
}
