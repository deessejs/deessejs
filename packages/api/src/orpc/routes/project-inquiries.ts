import { ORPCError } from "@orpc/server"
import {
  ProjectInquiryAcceptedV1,
  ProjectInquirySubmissionV1,
  PROJECT_INQUIRY_PROJECT_TYPES,
} from "@workspace/contracts/v1"
import { z } from "zod"
import { adminProcedure } from "../admin-middleware.js"
import { base } from "../base.js"
import { checkProjectInquirySubmissionLimit } from "../middleware/rate-limit.js"
import {
  findProjectInquiryRecord,
  listProjectInquiryRecords,
  normalizeProjectInquirySubmission,
  PROJECT_INQUIRY_STATUSES,
  submitProjectInquiry,
  updateProjectInquiryRecordStatus,
} from "@workspace/core/project-inquiries"
import { logger } from "../../constants/logger.js"

const projectTypeSchema = z.enum(PROJECT_INQUIRY_PROJECT_TYPES)
const inquiryFields = {
  id: z.string().uuid(),
  status: z.enum(PROJECT_INQUIRY_STATUSES),
  fullName: z.string(),
  workEmail: z.string(),
  projectTypes: z.array(projectTypeSchema).min(1),
  message: z.string(),
  companyName: z.string().nullable(),
  companySize: z.string().nullable(),
  companyWebsite: z.string().nullable(),
  statusUpdatedAt: z.string().datetime(),
  statusUpdatedBy: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
}

const adminInquiry = z.object(inquiryFields)
const adminInquiryList = z.object({
  inquiries: z.array(adminInquiry),
  nextOffset: z.number().int().nullable(),
})

const serializeInquiry = <
  T extends { statusUpdatedAt: Date; createdAt: Date; updatedAt: Date },
>(
  row: T
) => ({
  ...row,
  statusUpdatedAt: row.statusUpdatedAt.toISOString(),
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
})

export const submit = base
  .input(ProjectInquirySubmissionV1)
  .output(ProjectInquiryAcceptedV1)
  .errors({
    RATE_LIMITED: {
      status: 429,
      message: "Too many submissions. Please wait and try again.",
    },
  })
  .handler(async ({ input, context }) => {
    const submission = normalizeProjectInquirySubmission(input)

    const limit = await checkProjectInquirySubmissionLimit(
      submission.workEmail,
      context.headers,
    )
    if (!limit.allowed) {
      throw new ORPCError("RATE_LIMITED", {
        status: 429,
        data: { retryAfterSeconds: limit.resetSeconds },
      })
    }

    const result = await submitProjectInquiry({
      submission,
      requestId: context.requestId,
      onEmailFailure: (error, fields) =>
        logger.error("project_inquiry_email_delivery_failed", error, fields),
    })
    if (result.kind === "conflict" && result.reason === "missing-record") {
      throw new ORPCError("CONFLICT")
    }
    if (result.kind === "conflict") {
      throw new ORPCError("CONFLICT", {
        message: "IDEMPOTENCY_KEY_REUSED",
      })
    }
    return { accepted: true, inquiryId: result.inquiryId }
  })

const list = adminProcedure
  .input(
    z.object({
      projectType: projectTypeSchema.optional(),
      status: z.enum(PROJECT_INQUIRY_STATUSES).optional(),
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
    })
  )
  .output(adminInquiryList)
  .handler(async ({ input }) => {
    const rows = await listProjectInquiryRecords(input)
    const hasMore = rows.length > input.limit
    return {
      inquiries: (hasMore ? rows.slice(0, input.limit) : rows).map(
        serializeInquiry
      ),
      nextOffset: hasMore ? input.offset + input.limit : null,
    }
  })

const getById = adminProcedure
  .input(z.object({ id: z.string().uuid() }))
  .output(adminInquiry)
  .handler(async ({ input }) => {
    const row = await findProjectInquiryRecord(input.id)
    if (!row) throw new ORPCError("NOT_FOUND")
    return serializeInquiry(row)
  })

const updateStatus = adminProcedure
  .input(
    z.object({
      id: z.string().uuid(),
      status: z.enum(PROJECT_INQUIRY_STATUSES),
    })
  )
  .output(
    z.object({
      id: z.string().uuid(),
      status: z.enum(PROJECT_INQUIRY_STATUSES),
    })
  )
  .handler(async ({ input, context }) => {
    const row = await updateProjectInquiryRecordStatus({
      id: input.id,
      status: input.status,
      statusUpdatedAt: new Date(),
      statusUpdatedBy: context.user.id,
    })
    if (!row) throw new ORPCError("NOT_FOUND")
    return row
  })

export const projectInquiriesRouter = { submit }
export const adminProjectInquiriesRouter = { list, getById, updateStatus }
