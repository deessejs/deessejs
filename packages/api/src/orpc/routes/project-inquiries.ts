import { createHash } from "node:crypto"
import { and, arrayOverlaps, desc, eq } from "drizzle-orm"
import { ORPCError } from "@orpc/server"
import {
  ProjectInquiryAcceptedV1,
  ProjectInquirySubmissionV1,
  PROJECT_INQUIRY_PROJECT_TYPES,
} from "@workspace/contracts/v1"
import {
  db,
  projectInquiries,
} from "@workspace/database"
import { z } from "zod"
import { adminProcedure } from "../admin-middleware.js"
import { base } from "../base.js"
import { checkProjectInquirySubmissionLimit } from "../middleware/rate-limit.js"
import { sendProjectInquiryEmails } from "@workspace/core/project-inquiries"
import { logger } from "../../constants/logger.js"

const projectTypeSchema = z.enum(PROJECT_INQUIRY_PROJECT_TYPES)
const inquiryFields = {
  id: z.string().uuid(),
  status: z.enum(["new", "in_review", "qualified", "closed", "spam"]),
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

const inquirySelection = {
  id: projectInquiries.id,
  status: projectInquiries.status,
  fullName: projectInquiries.fullName,
  workEmail: projectInquiries.workEmail,
  projectTypes: projectInquiries.projectTypes,
  message: projectInquiries.message,
  companyName: projectInquiries.companyName,
  companySize: projectInquiries.companySize,
  companyWebsite: projectInquiries.companyWebsite,
  statusUpdatedAt: projectInquiries.statusUpdatedAt,
  statusUpdatedBy: projectInquiries.statusUpdatedBy,
  createdAt: projectInquiries.createdAt,
  updatedAt: projectInquiries.updatedAt,
}

const fingerprint = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex")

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
    const projectTypes = [...input.projectTypes].sort(
      (left, right) =>
        PROJECT_INQUIRY_PROJECT_TYPES.indexOf(left) -
        PROJECT_INQUIRY_PROJECT_TYPES.indexOf(right)
    )
    const normalized = {
      ...input,
      workEmail: input.workEmail.trim().toLowerCase(),
      projectTypes,
      companyName: input.companyName ?? null,
      companySize: input.companySize ?? null,
      companyWebsite: input.companyWebsite ?? null,
    }

    const limit = await checkProjectInquirySubmissionLimit(
      normalized.workEmail,
      context.headers,
    )
    if (!limit.allowed) {
      throw new ORPCError("RATE_LIMITED", {
        status: 429,
        data: { retryAfterSeconds: limit.resetSeconds },
      })
    }

    const requestFingerprint = fingerprint(normalized)
    const values = { ...normalized, requestFingerprint }

    const created = await db.transaction(async (tx) => {
      const [inquiry] = await tx
        .insert(projectInquiries)
        .values(values)
        .onConflictDoNothing({ target: projectInquiries.idempotencyKey })
        .returning({ id: projectInquiries.id })
      return inquiry
    })
    if (created) {
      await sendProjectInquiryEmails(
        {
          fullName: normalized.fullName,
          workEmail: normalized.workEmail,
          projectTypes: normalized.projectTypes,
          message: normalized.message,
          companyName: normalized.companyName,
          companySize: normalized.companySize,
          companyWebsite: normalized.companyWebsite,
        },
        created.id,
        context.requestId,
        (error, fields) =>
          logger.error("project_inquiry_email_delivery_failed", error, fields),
      )
      return { accepted: true, inquiryId: created.id }
    }

    const [existing] = await db
      .select({
        id: projectInquiries.id,
        requestFingerprint: projectInquiries.requestFingerprint,
      })
      .from(projectInquiries)
      .where(eq(projectInquiries.idempotencyKey, input.idempotencyKey))
      .limit(1)
    if (!existing) throw new ORPCError("CONFLICT")
    if (existing.requestFingerprint !== requestFingerprint) {
      throw new ORPCError("CONFLICT", {
        message: "IDEMPOTENCY_KEY_REUSED",
      })
    }
    return { accepted: true, inquiryId: existing.id }
  })

const list = adminProcedure
  .input(
    z.object({
      projectType: projectTypeSchema.optional(),
      status: z
        .enum(["new", "in_review", "qualified", "closed", "spam"])
        .optional(),
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
    })
  )
  .output(adminInquiryList)
  .handler(async ({ input }) => {
    const filters = []
    if (input.projectType) {
      filters.push(
        arrayOverlaps(projectInquiries.projectTypes, [input.projectType])
      )
    }
    if (input.status) filters.push(eq(projectInquiries.status, input.status))
    const rows = await db
      .select(inquirySelection)
      .from(projectInquiries)
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(desc(projectInquiries.createdAt), desc(projectInquiries.id))
      .limit(input.limit + 1)
      .offset(input.offset)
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
    const [row] = await db
      .select(inquirySelection)
      .from(projectInquiries)
      .where(eq(projectInquiries.id, input.id))
      .limit(1)
    if (!row) throw new ORPCError("NOT_FOUND")
    return serializeInquiry(row)
  })

const updateStatus = adminProcedure
  .input(
    z.object({
      id: z.string().uuid(),
      status: z.enum(["new", "in_review", "qualified", "closed", "spam"]),
    })
  )
  .output(
    z.object({
      id: z.string().uuid(),
      status: z.enum(["new", "in_review", "qualified", "closed", "spam"]),
    })
  )
  .handler(async ({ input, context }) => {
    const [row] = await db
      .update(projectInquiries)
      .set({
        status: input.status,
        statusUpdatedAt: new Date(),
        statusUpdatedBy: context.user.id,
      })
      .where(eq(projectInquiries.id, input.id))
      .returning({ id: projectInquiries.id, status: projectInquiries.status })
    if (!row) throw new ORPCError("NOT_FOUND")
    return row
  })

export const projectInquiriesRouter = { submit }
export const adminProjectInquiriesRouter = { list, getById, updateStatus }
