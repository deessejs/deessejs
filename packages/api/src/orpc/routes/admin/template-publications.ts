import { ORPCError } from "@orpc/server"
import { z } from "zod"
import { adminProcedure } from "../../middleware/admin-middleware.js"
import { API_BASE_PATH } from "../../../constants/base-path.js"
import { serverEnv } from "@workspace/env/server"
import {
  approveTemplatePublication,
  listPendingTemplatePublications,
  rejectTemplatePublication,
} from "@workspace/core/templates"

const publicationSummary = z.object({
  id: z.string().uuid(),
  templateId: z.string().uuid(),
  organizationName: z.string(),
  organizationSlug: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  owner: z.string(),
  repo: z.string(),
  category: z.string(),
  labels: z.array(z.string()),
  license: z.string(),
  canonicalUrl: z.string().url(),
  sourceCommit: z.string().regex(/^[a-f0-9]{40}$/),
  submittedAt: z.string().datetime(),
  distributionRightsConfirmed: z.boolean(),
  stars: z.number().int().nonnegative().nullable(),
  repositoryName: z.string(),
  imageUrl: z.string().url().nullable(),
})

const listOutput = z.object({ submissions: z.array(publicationSummary) })

const decisionErrors = {
  TEMPLATE_SUBMISSION_NOT_PENDING: {
    status: 409,
    message: "This publication request has already been reviewed.",
  },
  TEMPLATE_PUBLICATION_CONFLICT: {
    status: 409,
    message:
      "Another publication for this address is already current. Refresh and review the latest request.",
  },
}

export const approveTemplatePublicationInput = z.object({
  publicationId: z.string().uuid(),
  note: z.string().trim().max(1000).nullable().optional(),
})

export const rejectTemplatePublicationInput = z.object({
  publicationId: z.string().uuid(),
  reason: z.string().trim().min(1).max(1000),
})

export const list = adminProcedure.output(listOutput).handler(async () => {
  const rows = await listPendingTemplatePublications()

  return {
    submissions: rows.map((row) => ({
      ...row,
      submittedAt: row.submittedAt.toISOString(),
      imageUrl: row.imageObjectId
        ? `${serverEnv.API_BASE_URL}${API_BASE_PATH}/images/${row.imageObjectId}`
        : null,
    })),
  }
})

export const approve = adminProcedure
  .input(approveTemplatePublicationInput)
  .errors(decisionErrors)
  .output(
    z.object({
      id: z.string().uuid(),
      publicationState: z.literal("current"),
    })
  )
  .handler(async ({ context, input, errors }) => {
    try {
      const approved = await approveTemplatePublication({
        publicationId: input.publicationId,
        adminUserId: context.user.id,
        reviewedAt: new Date(),
        reviewReason: input.note?.trim() || null,
      })
      if (approved.kind === "forbidden") throw new ORPCError("FORBIDDEN")
      if (approved.kind === "not-pending")
        throw errors.TEMPLATE_SUBMISSION_NOT_PENDING()
      return { id: approved.id, publicationState: "current" as const }
    } catch (error) {
      if (isPostgresUniqueViolation(error)) {
        throw errors.TEMPLATE_PUBLICATION_CONFLICT()
      }
      throw error
    }
  })

export const reject = adminProcedure
  .input(rejectTemplatePublicationInput)
  .errors(decisionErrors)
  .output(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, input, errors }) => {
    const rejected = await rejectTemplatePublication({
      publicationId: input.publicationId,
      adminUserId: context.user.id,
      reviewedAt: new Date(),
      reviewReason: input.reason,
    })
    if (rejected.kind === "forbidden") throw new ORPCError("FORBIDDEN")
    if (rejected.kind === "not-pending")
      throw errors.TEMPLATE_SUBMISSION_NOT_PENDING()
    return { id: rejected.id }
  })

function isPostgresUniqueViolation(error: unknown): boolean {
  let current: unknown = error
  for (let depth = 0; depth < 5; depth += 1) {
    if (typeof current !== "object" || current === null) return false
    if ("code" in current && current.code === "23505") return true
    current = "cause" in current ? current.cause : null
  }
  return false
}

export const adminTemplatePublicationsRouter = { list, approve, reject }
