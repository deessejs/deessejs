import { ORPCError } from "@orpc/server"
import { z } from "zod"
import {
  approveBlockPublication,
  listPendingBlockPublications,
  rejectBlockPublication,
} from "@workspace/core/blocks"
import { adminProcedure } from "../../middleware/admin-middleware.js"

export const list = adminProcedure.handler(async () => {
  const rows = await listPendingBlockPublications()
  return {
    submissions: rows.map((row) => ({
      ...row,
      descriptor: JSON.parse(row.descriptor),
      submittedAt: row.submittedAt.toISOString(),
      reviewedAt: null,
    })),
  }
})

const decision = z.object({
  publicationId: z.string().uuid(),
  reason: z.string().trim().min(1).max(1000).nullable().optional(),
})
export const approve = adminProcedure
  .input(decision)
  .handler(async ({ input, context }) => {
    const result = await approveBlockPublication({
      publicationId: input.publicationId,
      reviewedBy: context.user.id,
      reviewedAt: new Date(),
      reviewReason: input.reason ?? null,
    })
    if (result.kind === "not-pending")
      throw new ORPCError("CONFLICT", {
        message: "Submission is no longer pending.",
      })
    if (result.kind === "invalid-owner")
      throw new ORPCError("CONFLICT", {
        message: "Only organization submissions can be reviewed here.",
      })
    return result.row
  })

export const reject = adminProcedure
  .input(decision)
  .handler(async ({ input, context }) => {
    if (!input.reason)
      throw new ORPCError("BAD_REQUEST", {
        message: "A rejection reason is required.",
      })
    const row = await rejectBlockPublication({
      publicationId: input.publicationId,
      reviewedBy: context.user.id,
      reviewedAt: new Date(),
      reviewReason: input.reason,
    })
    if (!row)
      throw new ORPCError("CONFLICT", {
        message: "Submission is no longer pending.",
      })
    return row
  })
export const adminBlockPublicationsRouter = { list, approve, reject }
