import { call } from "@orpc/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { submitUseCase, checkLimit } = vi.hoisted(() => ({
  submitUseCase: vi.fn(),
  checkLimit: vi.fn(),
}))

vi.mock("../../src/orpc/middleware/rate-limit.js", () => ({
  checkProjectInquirySubmissionLimit: checkLimit,
}))

import { submit } from "../../src/orpc/routes/project-inquiries.js"
import { testCoreClient } from "../fixtures/core-client.js"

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
  core: {
    ...testCoreClient,
    projectInquiries: {
      ...testCoreClient.projectInquiries,
      submitProjectInquiry: submitUseCase,
    },
  },
}

describe("project inquiry submission email behavior", () => {
  beforeEach(() => {
    submitUseCase.mockReset().mockImplementation(async ({ checkRateLimit }) => {
      const limit = await checkRateLimit("ada@example.com")
      return limit.allowed
        ? { kind: "accepted", inquiryId }
        : { kind: "rate-limited", resetSeconds: limit.resetSeconds }
    })
    checkLimit.mockReset().mockResolvedValue({ allowed: true, resetSeconds: 0 })
  })

  it("delegates normalized-email rate limiting to the Core submission operation", async () => {
    const result = await call(submit, request, { context })

    expect(result).toEqual({ accepted: true, inquiryId })
    expect(submitUseCase).toHaveBeenCalledWith({
      submission: { ...request, workEmail: "ADA@example.com" },
      requestId: "request-1",
      checkRateLimit: expect.any(Function),
      onEmailFailure: expect.any(Function),
    })
    expect(checkLimit).toHaveBeenCalledWith("ada@example.com", context.headers)
  })

  it("maps idempotency conflicts to the existing RPC error", async () => {
    submitUseCase.mockResolvedValue({ kind: "conflict", reason: "key-reused" })

    await expect(call(submit, request, { context })).rejects.toMatchObject({
      code: "CONFLICT",
      message: "IDEMPOTENCY_KEY_REUSED",
    })
  })
})
