import type { ProjectInquirySubmissionV1 } from "@workspace/contracts/v1"
import {
  findProjectInquiryById,
  findProjectInquiryByIdempotencyKey,
  insertProjectInquiry,
  listProjectInquiries,
  updateProjectInquiryStatus,
} from "@workspace/database/queries/project-inquiries"

export const PROJECT_INQUIRY_STATUSES = [
  "new",
  "in_review",
  "qualified",
  "closed",
  "spam",
] as const

export type ProjectInquiryStatus = (typeof PROJECT_INQUIRY_STATUSES)[number]
export type ProjectInquiryProjectType = ProjectInquirySubmissionV1["projectTypes"][number]
export type ProjectInquiryRecord = {
  id: string
  status: ProjectInquiryStatus
  fullName: string
  workEmail: string
  projectTypes: ProjectInquiryProjectType[]
  message: string
  companyName: string | null
  companySize: string | null
  companyWebsite: string | null
  statusUpdatedAt: Date
  statusUpdatedBy: string | null
  createdAt: Date
  updatedAt: Date
}

export type PersistProjectInquirySubmissionInput = {
  fullName: string
  workEmail: string
  projectTypes: ProjectInquiryProjectType[]
  message: string
  companyName: string | null
  companySize: string | null
  companyWebsite: string | null
  idempotencyKey: string
  requestFingerprint: string
}

export async function persistProjectInquirySubmission(
  values: PersistProjectInquirySubmissionInput
): Promise<{ id: string } | undefined> {
  return insertProjectInquiry(values)
}

export async function findProjectInquirySubmission(idempotencyKey: string): Promise<{ id: string; requestFingerprint: string } | undefined> {
  return findProjectInquiryByIdempotencyKey(idempotencyKey)
}


export async function listProjectInquiryRecords(
  input: {
    projectType?: ProjectInquiryProjectType | undefined
    status?: ProjectInquiryStatus | undefined
    limit: number
    offset: number
  }
): Promise<ProjectInquiryRecord[]> {
  return listProjectInquiries(input)
}

export async function findProjectInquiryRecord(id: string): Promise<ProjectInquiryRecord | undefined> {
  return findProjectInquiryById(id)
}

export async function updateProjectInquiryRecordStatus(
  input: {
    id: string
    status: ProjectInquiryStatus
    statusUpdatedAt: Date
    statusUpdatedBy: string
  }
): Promise<{ id: string; status: ProjectInquiryStatus } | undefined> {
  return updateProjectInquiryStatus(input)
}
