"use client"

import { orpc } from "@/lib/orpc"
import { ProjectInquiryForm } from "@/components/pages/project-inquiry-form"

export function ProjectInquiryFormContainer({ idPrefix }: { idPrefix: string }) {
  return (
    <ProjectInquiryForm
      idPrefix={idPrefix}
      onSubmit={(input) => orpc.projectInquiries.submit(input)}
    />
  )
}
