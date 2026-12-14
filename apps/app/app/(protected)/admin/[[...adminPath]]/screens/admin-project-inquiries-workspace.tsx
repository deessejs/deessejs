"use client"

import { useState } from "react"
import {
  useProjectInquiries,
  useUpdateProjectInquiryStatus,
  type InquiryProjectType,
  type InquiryStatus,
} from "@/hooks/admin/use-project-inquiries"
import { AdminProjectInquiryDetailDialog } from "@/app/(protected)/admin/[[...adminPath]]/screens/admin-project-inquiry-detail-dialog"
import { AdminProjectInquiryFilters } from "@/app/(protected)/admin/[[...adminPath]]/screens/admin-project-inquiry-filters"
import { AdminProjectInquiryResults } from "@/components/admin/project-inquiries/admin-project-inquiry-results"

export function AdminProjectInquiriesWorkspace() {
  const [status, setStatus] = useState<InquiryStatus | "all">("all")
  const [projectType, setProjectType] = useState<InquiryProjectType | "all">(
    "all"
  )
  const [offset, setOffset] = useState(0)
  const [selectedId, setSelectedId] = useState<string>()
  const query = useProjectInquiries(status, projectType, offset)
  const updateStatus = useUpdateProjectInquiryStatus()

  async function changeStatus(id: string, nextStatus: InquiryStatus) {
    try {
      await updateStatus.mutateAsync({ id, status: nextStatus })
    } catch {
      // The mutation error is rendered in the detail dialog.
    }
  }

  function changeInquiryStatus(value: InquiryStatus | "all") {
    setStatus(value)
    setOffset(0)
  }

  function changeProjectType(value: InquiryProjectType | "all") {
    setProjectType(value)
    setOffset(0)
  }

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
        onOpenChange={(open) => !open && setSelectedId(undefined)}
        onStatusChange={changeStatus}
        isUpdating={updateStatus.isPending}
        updateFailed={updateStatus.isError}
      />
    </>
  )
}
