import { changeProjectInquiryStatus } from "@/project-inquiries/management.js"
import {
  findProjectInquiryRecord,
  listProjectInquiryRecords,
} from "@/project-inquiries/persistence.js"
import { submitProjectInquiry } from "@/project-inquiries/submission.js"

export {
  sendProjectInquiryEmails,
  type ProjectInquiryEmailData,
  type ProjectInquiryEmailFailure,
} from "@/project-inquiries/email.js"
export {
  findProjectInquiryRecord,
  findProjectInquirySubmission,
  listProjectInquiryRecords,
  persistProjectInquirySubmission,
  updateProjectInquiryRecordStatus,
  PROJECT_INQUIRY_STATUSES,
  type PersistProjectInquirySubmissionInput,
  type ProjectInquiryProjectType,
  type ProjectInquiryRecord,
  type ProjectInquiryStatus,
} from "@/project-inquiries/persistence.js"
export {
  normalizeProjectInquirySubmission,
  submitProjectInquiry,
  type PreparedProjectInquirySubmission,
} from "@/project-inquiries/submission.js"
export { changeProjectInquiryStatus } from "@/project-inquiries/management.js"
export const projectInquiryCapabilities = Object.freeze({
  changeProjectInquiryStatus,
  findProjectInquiryRecord,
  listProjectInquiryRecords,
  submitProjectInquiry,
})
