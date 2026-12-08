import {
  updateProjectInquiryRecordStatus,
  type ProjectInquiryRecord,
  type ProjectInquiryStatus,
} from "./persistence.js"

export function changeProjectInquiryStatus(input: {
  id: string
  status: ProjectInquiryStatus
  changedBy: string
}): Promise<Pick<ProjectInquiryRecord, "id" | "status"> | undefined> {
  return updateProjectInquiryRecordStatus({
    id: input.id,
    status: input.status,
    statusUpdatedAt: new Date(),
    statusUpdatedBy: input.changedBy,
  })
}
