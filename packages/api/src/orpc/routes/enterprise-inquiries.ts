import { createHash } from "node:crypto"
import { and, desc, eq } from "drizzle-orm"
import { ORPCError } from "@orpc/server"
import {
  EnterpriseInquiryAcceptedV1,
  EnterpriseInquirySubmissionV1,
} from "@workspace/contracts/v1"
import { db, enterpriseInquiries } from "@workspace/database"
import { z } from "zod"
import { adminProcedure } from "../admin-middleware.js"
import { base } from "../base.js"
import { checkIpLimit, clientIp } from "../middleware/rate-limit.js"

const inquiryFields = {
  id: z.string().uuid(),
  requestType: z.enum(["enterprise", "delivery"]),
  status: z.enum(["new", "in_review", "qualified", "closed", "spam"]),
  fullName: z.string(),
  workEmail: z.string(),
  companyName: z.string().nullable(),
  message: z.string().nullable(),
  companySize: z.string().nullable(),
  companyWebsite: z.string().nullable(),
  countryCode: z.string().nullable(),
  region: z.string().nullable(),
  repositoryUrl: z.string().nullable(),
  architecture: z.string().nullable(),
  targetDatabaseCloud: z.string().nullable(),
  deadline: z.string().nullable(),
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
  .input(EnterpriseInquirySubmissionV1)
  .output(EnterpriseInquiryAcceptedV1)
  .errors({
    RATE_LIMITED: {
      status: 429,
      message: "Too many submissions. Please wait and try again.",
    },
  })
  .handler(async ({ input, context }) => {
    const ip = clientIp(context.headers)
    const limit = checkIpLimit(ip)
    if (!limit.allowed) {
      throw new ORPCError("RATE_LIMITED", {
        status: 429,
        data: { retryAfterSeconds: limit.resetSeconds },
      })
    }

    const normalized = {
      ...input,
      workEmail: input.workEmail.trim().toLowerCase(),
      ...(input.requestType === "enterprise"
        ? { countryCode: input.countryCode?.toUpperCase() }
        : {}),
    }
    const requestFingerprint = fingerprint(normalized)
    const values = {
      requestType: input.requestType,
      fullName: input.fullName,
      workEmail: normalized.workEmail,
      companyName: input.companyName ?? null,
      message: input.requestType === "enterprise" ? input.message : null,
      companySize:
        input.requestType === "enterprise" ? (input.companySize ?? null) : null,
      companyWebsite:
        input.requestType === "enterprise"
          ? (input.companyWebsite ?? null)
          : null,
      countryCode:
        input.requestType === "enterprise"
          ? (normalized.countryCode ?? null)
          : null,
      region:
        input.requestType === "enterprise" ? (input.region ?? null) : null,
      repositoryUrl:
        input.requestType === "delivery" ? input.repositoryUrl : null,
      architecture:
        input.requestType === "delivery" ? input.architecture : null,
      targetDatabaseCloud:
        input.requestType === "delivery" ? input.targetDatabaseCloud : null,
      deadline: input.requestType === "delivery" ? input.deadline : null,
      idempotencyKey: input.idempotencyKey,
      requestFingerprint,
    }

    const [created] = await db
      .insert(enterpriseInquiries)
      .values(values)
      .onConflictDoNothing({ target: enterpriseInquiries.idempotencyKey })
      .returning({ id: enterpriseInquiries.id })
    if (created) return { accepted: true, inquiryId: created.id }

    const [existing] = await db
      .select({
        id: enterpriseInquiries.id,
        requestFingerprint: enterpriseInquiries.requestFingerprint,
      })
      .from(enterpriseInquiries)
      .where(eq(enterpriseInquiries.idempotencyKey, input.idempotencyKey))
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
      requestType: z.enum(["enterprise", "delivery"]).optional(),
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
    if (input.requestType)
      filters.push(eq(enterpriseInquiries.requestType, input.requestType))
    if (input.status) filters.push(eq(enterpriseInquiries.status, input.status))
    const rows = await db
      .select({
        id: enterpriseInquiries.id,
        requestType: enterpriseInquiries.requestType,
        status: enterpriseInquiries.status,
        fullName: enterpriseInquiries.fullName,
        workEmail: enterpriseInquiries.workEmail,
        companyName: enterpriseInquiries.companyName,
        message: enterpriseInquiries.message,
        companySize: enterpriseInquiries.companySize,
        companyWebsite: enterpriseInquiries.companyWebsite,
        countryCode: enterpriseInquiries.countryCode,
        region: enterpriseInquiries.region,
        repositoryUrl: enterpriseInquiries.repositoryUrl,
        architecture: enterpriseInquiries.architecture,
        targetDatabaseCloud: enterpriseInquiries.targetDatabaseCloud,
        deadline: enterpriseInquiries.deadline,
        statusUpdatedAt: enterpriseInquiries.statusUpdatedAt,
        statusUpdatedBy: enterpriseInquiries.statusUpdatedBy,
        createdAt: enterpriseInquiries.createdAt,
        updatedAt: enterpriseInquiries.updatedAt,
      })
      .from(enterpriseInquiries)
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(
        desc(enterpriseInquiries.createdAt),
        desc(enterpriseInquiries.id)
      )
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
      .select({
        id: enterpriseInquiries.id,
        requestType: enterpriseInquiries.requestType,
        status: enterpriseInquiries.status,
        fullName: enterpriseInquiries.fullName,
        workEmail: enterpriseInquiries.workEmail,
        companyName: enterpriseInquiries.companyName,
        message: enterpriseInquiries.message,
        companySize: enterpriseInquiries.companySize,
        companyWebsite: enterpriseInquiries.companyWebsite,
        countryCode: enterpriseInquiries.countryCode,
        region: enterpriseInquiries.region,
        repositoryUrl: enterpriseInquiries.repositoryUrl,
        architecture: enterpriseInquiries.architecture,
        targetDatabaseCloud: enterpriseInquiries.targetDatabaseCloud,
        deadline: enterpriseInquiries.deadline,
        statusUpdatedAt: enterpriseInquiries.statusUpdatedAt,
        statusUpdatedBy: enterpriseInquiries.statusUpdatedBy,
        createdAt: enterpriseInquiries.createdAt,
        updatedAt: enterpriseInquiries.updatedAt,
      })
      .from(enterpriseInquiries)
      .where(eq(enterpriseInquiries.id, input.id))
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
      .update(enterpriseInquiries)
      .set({
        status: input.status,
        statusUpdatedAt: new Date(),
        statusUpdatedBy: context.user.id,
      })
      .where(eq(enterpriseInquiries.id, input.id))
      .returning({
        id: enterpriseInquiries.id,
        status: enterpriseInquiries.status,
      })
    if (!row) throw new ORPCError("NOT_FOUND")
    return row
  })

export const enterpriseInquiriesRouter = { submit }
export const adminEnterpriseInquiriesRouter = { list, getById, updateStatus }
