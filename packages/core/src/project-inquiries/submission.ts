import { createHash } from "node:crypto"
import {
  PROJECT_INQUIRY_PROJECT_TYPES,
  type ProjectInquirySubmissionV1,
} from "@workspace/contracts/v1"
import {
  type ProjectInquiryEmailFailure,
  sendProjectInquiryEmails,
} from "@/project-inquiries/email.js"
import {
  findProjectInquirySubmission,
  persistProjectInquirySubmission,
  type PersistProjectInquirySubmissionInput,
} from "@/project-inquiries/persistence.js"

export type PreparedProjectInquirySubmission = Omit<
  PersistProjectInquirySubmissionInput,
  "requestFingerprint"
>

export function normalizeProjectInquirySubmission(
  input: ProjectInquirySubmissionV1
): PreparedProjectInquirySubmission {
  const projectTypes = [...input.projectTypes].sort(
    (left, right) =>
      PROJECT_INQUIRY_PROJECT_TYPES.indexOf(left) -
      PROJECT_INQUIRY_PROJECT_TYPES.indexOf(right)
  )
  return {
    ...input,
    workEmail: input.workEmail.trim().toLowerCase(),
    projectTypes,
    companyName: input.companyName ?? null,
    companySize: input.companySize ?? null,
    companyWebsite: input.companyWebsite ?? null,
  }
}

export async function submitProjectInquiry(input: {
  submission: ProjectInquirySubmissionV1
  requestId: string
  onEmailFailure: (error: unknown, context: ProjectInquiryEmailFailure) => void
  checkRateLimit: (normalizedEmail: string) => Promise<{ allowed: boolean; resetSeconds: number }>
}): Promise<
  | { kind: "accepted"; inquiryId: string }
  | { kind: "conflict"; reason: "missing-record" | "key-reused" }
  | { kind: "rate-limited"; resetSeconds: number }
> {
  const submission = normalizeProjectInquirySubmission(input.submission)
  const limit = await input.checkRateLimit(submission.workEmail)
  if (!limit.allowed) return { kind: "rate-limited", resetSeconds: limit.resetSeconds }
  const requestFingerprint = createHash("sha256")
    .update(JSON.stringify(submission))
    .digest("hex")
  const values = { ...submission, requestFingerprint }
  const created = await persistProjectInquirySubmission(values)
  if (created) {
    await sendProjectInquiryEmails(
      {
        fullName: values.fullName,
        workEmail: values.workEmail,
        projectTypes: values.projectTypes,
        message: values.message,
        companyName: values.companyName,
        companySize: values.companySize,
        companyWebsite: values.companyWebsite,
      },
      created.id,
      input.requestId,
      input.onEmailFailure
    )
    return { kind: "accepted", inquiryId: created.id }
  }

  const existing = await findProjectInquirySubmission(values.idempotencyKey)
  if (!existing) return { kind: "conflict", reason: "missing-record" }
  if (existing.requestFingerprint !== requestFingerprint) {
    return { kind: "conflict", reason: "key-reused" }
  }
  return { kind: "accepted", inquiryId: existing.id }
}
