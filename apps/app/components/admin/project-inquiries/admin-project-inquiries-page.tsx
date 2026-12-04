"use client"

import { useState } from "react"
import {
  type InquiryProjectType,
  type InquiryStatus,
  useProjectInquiries,
  useUpdateProjectInquiryStatus,
} from "@/hooks/admin/use-project-inquiries"

import { InquiryFilters } from "./inquiry-filters.js"
import { InquiryResults } from "./inquiry-results.js"
import { InquiryDetailDialog } from "./inquiry-detail-dialog.js"

export function AdminProjectInquiriesPage() {
  const [status, setStatus] = useState<InquiryStatus | "all">("all")
  const [projectType, setProjectType] = useState<InquiryProjectType | "all">(
    "all"
  )
  const [offset, setOffset] = useState(0)
  const [selectedId, setSelectedId] = useState<string>()
  const inquiries = useProjectInquiries(status, projectType, offset)
  const updateStatus = useUpdateProjectInquiryStatus()

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Project inquiries</h1>
        <p className="text-sm text-muted-foreground">
          Review and track requests submitted by prospective customers.
        </p>
      </header>
      <InquiryFilters
        status={status}
        projectType={projectType}
        onStatusChange={(value) => {
          setStatus(value)
          setOffset(0)
        }}
        onProjectTypeChange={(value) => {
          setProjectType(value)
          setOffset(0)
        }}
      />
      <InquiryResults
        query={inquiries}
        offset={offset}
        onOffsetChange={setOffset}
        onSelect={setSelectedId}
      />
      <InquiryDetailDialog
        id={selectedId}
        onOpenChange={(open) => !open && setSelectedId(undefined)}
        onStatusChange={async (id, nextStatus) => {
          try {
            await updateStatus.mutateAsync({ id, status: nextStatus })
          } catch {
            // The mutation error is rendered in the detail dialog.
          }
        }}
        isUpdating={updateStatus.isPending}
        updateFailed={updateStatus.isError}
      />
    </div>
  )
}
