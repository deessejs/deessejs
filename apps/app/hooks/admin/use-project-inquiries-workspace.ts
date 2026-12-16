"use client"

import { useState } from "react"
import {
  useProjectInquiries,
  useProjectInquiry,
  useUpdateProjectInquiryStatus,
  type InquiryProjectType,
  type InquiryStatus,
} from "@/hooks/admin/use-project-inquiries"

export function useProjectInquiriesWorkspace() {
  const [status, setStatus] = useState<InquiryStatus | "all">("all")
  const [projectType, setProjectType] = useState<InquiryProjectType | "all">(
    "all"
  )
  const [offset, setOffset] = useState(0)
  const [selectedId, setSelectedId] = useState<string>()
  const query = useProjectInquiries(status, projectType, offset)
  const detail = useProjectInquiry(selectedId)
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

  return {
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
  }
}
