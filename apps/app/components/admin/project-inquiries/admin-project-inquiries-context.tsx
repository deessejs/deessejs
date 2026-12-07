"use client"

import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import {
  useProjectInquiries,
  useUpdateProjectInquiryStatus,
} from "@/hooks/admin/use-project-inquiries"
import { AdminProjectInquiryDetailDialog } from "./admin-project-inquiry-detail-dialog"
import type {
  InquiryProjectType,
  InquiryStatus,
} from "@/hooks/admin/use-project-inquiries"

export type ProjectInquiriesContextValue = {
  status: InquiryStatus | "all"
  projectType: InquiryProjectType | "all"
  offset: number
  query: ReturnType<typeof useProjectInquiries>
  setStatus: (value: InquiryStatus | "all") => void
  setProjectType: (value: InquiryProjectType | "all") => void
  setOffset: (offset: number) => void
  selectInquiry: (id: string) => void
}
export const ProjectInquiriesContext =
  createContext<ProjectInquiriesContextValue | null>(null)

export function AdminProjectInquiriesProvider({
  children,
}: {
  children: ReactNode
}) {
  const [status, setStatus] = useState<InquiryStatus | "all">("all")
  const [projectType, setProjectType] = useState<InquiryProjectType | "all">(
    "all"
  )
  const [offset, setOffset] = useState(0)
  const [selectedId, setSelectedId] = useState<string>()
  const inquiries = useProjectInquiries(status, projectType, offset)
  const updateStatus = useUpdateProjectInquiryStatus()

  const changeStatus = useCallback(
    async (id: string, nextStatus: InquiryStatus) => {
      try {
        await updateStatus.mutateAsync({ id, status: nextStatus })
      } catch {
        // The mutation error is rendered in the detail dialog.
      }
    },
    [updateStatus]
  )
  const changeProjectType = useCallback((value: InquiryProjectType | "all") => {
    setProjectType(value)
    setOffset(0)
  }, [])
  const changeInquiryStatus = useCallback((value: InquiryStatus | "all") => {
    setStatus(value)
    setOffset(0)
  }, [])
  const contextValue = useMemo(
    () => ({
      status,
      projectType,
      offset,
      query: inquiries,
      setStatus: changeInquiryStatus,
      setProjectType: changeProjectType,
      setOffset,
      selectInquiry: setSelectedId,
    }),
    [
      changeInquiryStatus,
      changeProjectType,
      inquiries,
      offset,
      projectType,
      status,
    ]
  )

  return (
    <ProjectInquiriesContext.Provider value={contextValue}>
      {children}
      <AdminProjectInquiryDetailDialog
        id={selectedId}
        onOpenChange={(open) => !open && setSelectedId(undefined)}
        onStatusChange={changeStatus}
        isUpdating={updateStatus.isPending}
        updateFailed={updateStatus.isError}
      />
    </ProjectInquiriesContext.Provider>
  )
}
