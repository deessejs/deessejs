import { changeProjectInquiryStatus } from "./management.js"
import {
  findProjectInquiryRecord,
  listProjectInquiryRecords,
} from "./persistence.js"
import { submitProjectInquiry } from "./submission.js"

export {
  sendProjectInquiryEmails,
  type ProjectInquiryEmailData,
  type ProjectInquiryEmailFailure,
} from "./email.js"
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
} from "./persistence.js"
export {
  normalizeProjectInquirySubmission,
  submitProjectInquiry,
  type PreparedProjectInquirySubmission,
} from "./submission.js"
export { changeProjectInquiryStatus } from "./management.js"
export const projectInquiryCapabilities = Object.freeze({
  changeProjectInquiryStatus,
  findProjectInquiryRecord,
  listProjectInquiryRecords,
  submitProjectInquiry,
})
