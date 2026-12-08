import { createHash } from "node:crypto"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ProjectInquirySubmissionV1 } from "@workspace/contracts/v1"

const { persist, find, send } = vi.hoisted(() => ({
  persist: vi.fn(),
  find: vi.fn(),
  send: vi.fn(),
}))

vi.mock("../src/project-inquiries/persistence.js", () => ({
  persistProjectInquirySubmission: persist,
  findProjectInquirySubmission: find,
}))

vi.mock("../src/project-inquiries/email.js", () => ({
  sendProjectInquiryEmails: send,
}))

import {
  normalizeProjectInquirySubmission,
  submitProjectInquiry,
} from "../src/project-inquiries/submission.js"

const request = {
  fullName: "Ada Lovelace",
  workEmail: " ADA@example.com ",
  projectTypes: ["saas", "mobile_app"],
  message: "A project inquiry",
  idempotencyKey: "00000000-0000-4000-8000-000000000001",
}
const inquiryId = "00000000-0000-4000-8000-000000000002"
const parsedRequest = ProjectInquirySubmissionV1.parse(request)

describe("project inquiry submission use case", () => {
  beforeEach(() => {
    persist.mockReset()
    find.mockReset()
    send.mockReset()
  })

  it("normalizes input and sends email only after a new insert", async () => {
    const submission = normalizeProjectInquirySubmission(parsedRequest)
    expect(submission).toMatchObject({
      workEmail: "ada@example.com",
      projectTypes: ["mobile_app", "saas"],
      companyName: null,
      companySize: null,
      companyWebsite: null,
    })
    persist.mockImplementation(async () => {
      expect(send).not.toHaveBeenCalled()
      return { id: inquiryId }
    })

    const result = await submitProjectInquiry({
      submission,
      requestId: "request-1",
      onEmailFailure: vi.fn(),
    })

    expect(result).toEqual({ kind: "accepted", inquiryId })
    expect(send).toHaveBeenCalledOnce()
    expect(find).not.toHaveBeenCalled()
  })

  it("accepts an identical replay without sending email again", async () => {
    const submission = normalizeProjectInquirySubmission(parsedRequest)
    const requestFingerprint = createHash("sha256")
      .update(JSON.stringify(submission))
      .digest("hex")
    persist.mockResolvedValue(undefined)
    find.mockResolvedValue({ id: inquiryId, requestFingerprint })

    await expect(
      submitProjectInquiry({
        submission,
        requestId: "request-2",
        onEmailFailure: vi.fn(),
      })
    ).resolves.toEqual({ kind: "accepted", inquiryId })
    expect(send).not.toHaveBeenCalled()
  })

  it("returns a conflict when an idempotency key is reused", async () => {
    persist.mockResolvedValue(undefined)
    find.mockResolvedValue({ id: inquiryId, requestFingerprint: "different" })

    await expect(
      submitProjectInquiry({
        submission: normalizeProjectInquirySubmission(parsedRequest),
        requestId: "request-3",
        onEmailFailure: vi.fn(),
      })
    ).resolves.toEqual({ kind: "conflict", reason: "key-reused" })
    expect(send).not.toHaveBeenCalled()
  })
})
