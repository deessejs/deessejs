import { createHash } from "node:crypto"
import { call } from "@orpc/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  ProjectInquirySubmissionV1,
  PROJECT_INQUIRY_PROJECT_TYPES,
} from "@workspace/contracts/v1"

const { state, persistSubmission, findSubmission, sendEmails, checkLimit, projectInquiryStatuses } = vi.hoisted(() => ({
  state: {
    committed: false,
    inserted: undefined as { id: string } | undefined,
    existing: undefined as { id: string; requestFingerprint: string } | undefined,
  },
  persistSubmission: vi.fn(),
  findSubmission: vi.fn(),
  sendEmails: vi.fn(),
  checkLimit: vi.fn(),
  projectInquiryStatuses: ["new", "in_review", "qualified", "closed", "spam"] as const,
}))

vi.mock("@workspace/core/project-inquiries", () => ({
  PROJECT_INQUIRY_STATUSES: projectInquiryStatuses,
  listProjectInquiryRecords: vi.fn(),
  findProjectInquiryRecord: vi.fn(),
  updateProjectInquiryRecordStatus: vi.fn(),
  persistProjectInquirySubmission: persistSubmission,
  findProjectInquirySubmission: findSubmission,
  sendProjectInquiryEmails: sendEmails,
}))

vi.mock("../../src/orpc/middleware/rate-limit.js", () => ({
  checkProjectInquirySubmissionLimit: checkLimit,
}))

import { submit } from "../../src/orpc/routes/project-inquiries.js"

const request = {
  fullName: "Ada Lovelace",
  workEmail: " ADA@example.com ",
  projectTypes: ["saas"],
  message: "We need help building a new product.",
  idempotencyKey: "00000000-0000-4000-8000-000000000001",
}
const inquiryId = "00000000-0000-4000-8000-000000000002"

const context = {
  headers: new Headers(),
  user: null,
  session: null,
  requestId: "request-1",
}

const parsedRequest = ProjectInquirySubmissionV1.parse(request)
const normalizedRequest = {
  ...parsedRequest,
  workEmail: parsedRequest.workEmail.trim().toLowerCase(),
  projectTypes: [...parsedRequest.projectTypes].sort(
    (left, right) =>
      PROJECT_INQUIRY_PROJECT_TYPES.indexOf(left) -
      PROJECT_INQUIRY_PROJECT_TYPES.indexOf(right),
  ),
  companyName: parsedRequest.companyName ?? null,
  companySize: parsedRequest.companySize ?? null,
  companyWebsite: parsedRequest.companyWebsite ?? null,
}
const expectedFingerprint = createHash("sha256")
  .update(JSON.stringify(normalizedRequest))
  .digest("hex")

describe("project inquiry submission email behavior", () => {
  beforeEach(() => {
    state.committed = false
    state.inserted = { id: inquiryId }
    state.existing = undefined
    sendEmails.mockReset().mockImplementation(async () => {
      if (!state.committed) throw new Error("Inquiry transaction has not committed")
    })
    checkLimit.mockReset().mockResolvedValue({ allowed: true, resetSeconds: 0 })
    persistSubmission.mockReset().mockImplementation(async () => {
      state.committed = true
      return state.inserted
    })
    findSubmission.mockReset().mockImplementation(async () => state.existing)
  })

  it("sends notifications only after the new inquiry transaction commits", async () => {
    const result = await call(submit, request, { context })

    expect(result).toEqual({ accepted: true, inquiryId })
    expect(sendEmails).toHaveBeenCalledOnce()
    expect(sendEmails).toHaveBeenCalledWith(
      expect.objectContaining({ workEmail: "ada@example.com" }),
      inquiryId,
      "request-1",
      expect.any(Function),
    )
  })

  it("does not send notifications again when the idempotency key replays", async () => {
    state.inserted = undefined
    state.existing = { id: inquiryId, requestFingerprint: expectedFingerprint }

    const result = await call(submit, request, { context })

    expect(result).toEqual({ accepted: true, inquiryId })
    expect(sendEmails).not.toHaveBeenCalled()
  })
})
