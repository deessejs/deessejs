import { call } from "@orpc/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ProjectInquirySubmissionV1 } from "@workspace/contracts/v1"

const { prepareSubmission, submitUseCase, checkLimit, projectInquiryStatuses } = vi.hoisted(() => ({
  prepareSubmission: vi.fn(),
  submitUseCase: vi.fn(),
  checkLimit: vi.fn(),
  projectInquiryStatuses: ["new", "in_review", "qualified", "closed", "spam"] as const,
}))

vi.mock("@workspace/core/project-inquiries", () => ({
  PROJECT_INQUIRY_STATUSES: projectInquiryStatuses,
  listProjectInquiryRecords: vi.fn(),
  findProjectInquiryRecord: vi.fn(),
  updateProjectInquiryRecordStatus: vi.fn(),
  prepareProjectInquirySubmission: prepareSubmission,
  submitProjectInquiry: submitUseCase,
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

const preparedSubmission = {
  ...ProjectInquirySubmissionV1.parse(request),
  workEmail: "ada@example.com",
  companyName: null,
  companySize: null,
  companyWebsite: null,
}

describe("project inquiry submission email behavior", () => {
  beforeEach(() => {
    prepareSubmission.mockReset().mockReturnValue(preparedSubmission)
    submitUseCase.mockReset().mockResolvedValue({ kind: "accepted", inquiryId })
    checkLimit.mockReset().mockResolvedValue({ allowed: true, resetSeconds: 0 })
  })

  it("checks the normalized email before calling the Core submission operation", async () => {
    const result = await call(submit, request, { context })

    expect(result).toEqual({ accepted: true, inquiryId })
    expect(checkLimit).toHaveBeenCalledWith("ada@example.com", context.headers)
    expect(submitUseCase).toHaveBeenCalledWith({
      submission: preparedSubmission,
      requestId: "request-1",
      onEmailFailure: expect.any(Function),
    })
  })

  it("maps idempotency conflicts to the existing RPC error", async () => {
    submitUseCase.mockResolvedValue({ kind: "conflict", reason: "key-reused" })

    await expect(call(submit, request, { context })).rejects.toMatchObject({
      code: "CONFLICT",
      message: "IDEMPOTENCY_KEY_REUSED",
    })
  })
})
