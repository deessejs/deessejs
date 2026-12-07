import { createHash } from "node:crypto"
import { call } from "@orpc/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  ProjectInquirySubmissionV1,
  PROJECT_INQUIRY_PROJECT_TYPES,
} from "@workspace/contracts/v1"

const { state, db, sendEmails, checkLimit } = vi.hoisted(() => ({
  state: {
    committed: false,
    insertedRows: [] as Array<{ id: string }>,
    existingRows: [] as Array<{ id: string; requestFingerprint: string }>,
  },
  db: { transaction: vi.fn(), select: vi.fn() },
  sendEmails: vi.fn(),
  checkLimit: vi.fn(),
}))

vi.mock("@workspace/database", () => {
  const projectInquiries = new Proxy(
    {},
    { get: (_target, property) => String(property) },
  )
  return { db, projectInquiries }
})

vi.mock("drizzle-orm", () => ({
  and: (...values: unknown[]) => values,
  arrayOverlaps: (...values: unknown[]) => values,
  desc: (...values: unknown[]) => values,
  eq: (...values: unknown[]) => values,
}))

vi.mock("@workspace/core/project-inquiries", () => ({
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

const returningInsertedRows = async () => state.insertedRows
const insertOnConflict = () => ({ returning: returningInsertedRows })
const insertValues = () => ({ onConflictDoNothing: insertOnConflict })
const insertIntoTable = () => ({ values: insertValues })
const createTransaction = () => ({ insert: insertIntoTable })
const selectLimit = async () => state.existingRows
const selectWhere = () => ({ limit: selectLimit })
const selectFrom = () => ({ where: selectWhere })

describe("project inquiry submission email behavior", () => {
  beforeEach(() => {
    state.committed = false
    state.insertedRows = [{ id: inquiryId }]
    state.existingRows = []
    sendEmails.mockReset().mockImplementation(async () => {
      if (!state.committed) throw new Error("Inquiry transaction has not committed")
    })
    checkLimit.mockReset().mockResolvedValue({ allowed: true, resetSeconds: 0 })
    db.transaction.mockReset().mockImplementation(async (callback) => {
      const result = await callback(createTransaction())
      state.committed = true
      return result
    })
    db.select.mockReset().mockImplementation(() => ({ from: selectFrom }))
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
    state.insertedRows = []
    state.existingRows = [{ id: inquiryId, requestFingerprint: expectedFingerprint }]

    const result = await call(submit, request, { context })

    expect(result).toEqual({ accepted: true, inquiryId })
    expect(sendEmails).not.toHaveBeenCalled()
  })
})
