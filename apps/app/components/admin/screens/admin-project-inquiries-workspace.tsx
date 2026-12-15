"use client"

import type { useProjectInquiriesWorkspace } from "@/hooks/admin/use-project-inquiries-workspace"
import { AdminProjectInquiryDetailDialog } from "@/components/admin/screens/admin-project-inquiry-detail-dialog.tsx"
import { AdminProjectInquiryFilters } from "@/components/admin/screens/admin-project-inquiry-filters.tsx"
import { AdminProjectInquiryResults } from "@/components/admin/project-inquiries/admin-project-inquiry-results"

export function AdminProjectInquiriesWorkspace({
  view,
}: {
  view: ReturnType<typeof useProjectInquiriesWorkspace>
}) {
  const {
    status,
    projectType,
    offset,
    selectedId,
    query,
    detail,
    updateStatus,
    changeStatus,
    changeInquiryStatus,
    changeProjectType,
    setOffset,
    setSelectedId,
  } = view
  return (
    <>
      <section aria-labelledby="project-inquiry-filters-heading">
        <h2 id="project-inquiry-filters-heading" className="sr-only">
          Filter inquiries
        </h2>
        <AdminProjectInquiryFilters
          status={status}
          projectType={projectType}
          onStatusChange={changeInquiryStatus}
          onProjectTypeChange={changeProjectType}
        />
      </section>
      <section aria-labelledby="project-inquiry-results-heading">
        <h2 id="project-inquiry-results-heading" className="sr-only">
          Inquiry inbox
        </h2>
        <AdminProjectInquiryResults
          query={query}
          offset={offset}
          onOffsetChange={setOffset}
          onSelectInquiry={setSelectedId}
        />
      </section>
      <AdminProjectInquiryDetailDialog
        id={selectedId}
        query={detail}
        onOpenChange={(open) => !open && setSelectedId(undefined)}
        onStatusChange={changeStatus}
        isUpdating={updateStatus.isPending}
        updateFailed={updateStatus.isError}
      />
    </>
  )
}
