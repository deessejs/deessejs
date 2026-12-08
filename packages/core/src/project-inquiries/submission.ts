import { createHash } from "node:crypto"
import {
  PROJECT_INQUIRY_PROJECT_TYPES,
  type ProjectInquirySubmissionV1,
} from "@workspace/contracts/v1"
import {
  type ProjectInquiryEmailFailure,
  sendProjectInquiryEmails,
} from "./email.js"
import {
  findProjectInquirySubmission,
  persistProjectInquirySubmission,
  type PersistProjectInquirySubmissionInput,
} from "./persistence.js"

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
  submission: PreparedProjectInquirySubmission
  requestId: string
  onEmailFailure: (error: unknown, context: ProjectInquiryEmailFailure) => void
}): Promise<
  | { kind: "accepted"; inquiryId: string }
  | { kind: "conflict"; reason: "missing-record" | "key-reused" }
> {
  const requestFingerprint = createHash("sha256")
    .update(JSON.stringify(input.submission))
    .digest("hex")
  const values = { ...input.submission, requestFingerprint }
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
