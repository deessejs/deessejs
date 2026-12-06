import { ORPCError } from "@orpc/server"
import { eq, desc } from "drizzle-orm"
import { z } from "zod"
import { serverEnv } from "@workspace/env/server"
import { db, playbookSignups } from "@workspace/database"
import { mailer, subscribeToPlaybookUpdates, templates } from "@workspace/email"
import { base } from "../base.js"
import { logger } from "../../constants/logger.js"
import { adminProcedure } from "../admin-middleware.js"
import {
  checkEmailDedup,
  checkIpLimit,
  clientIp,
} from "../middleware/rate-limit.js"

const signupInput = z.object({
  email: z.string().email(),
  consentMarketing: z.boolean().optional(),
})
const duplicateSignupMessage =
  "We recently received a request for this email. Please wait a minute before trying again."

/**
 * Persist the accepted request before either the marketing opt-in or the
 * transactional email. A history write failure is logged without personal
 * data and does not block the public PDF email. `accepted` records a transport
 * response, not inbox delivery.
 */
export const signup = base
  .input(signupInput)
  .errors({
    RATE_LIMITED: {
      message:
        "You've sent a few signups recently. Please wait a minute and try again.",
    },
    DUPLICATE_SIGNUP: {
      message: duplicateSignupMessage,
    },
    EMAIL_SEND_FAILED: {
      message:
        "We couldn't confirm the email request. Check your inbox before trying again.",
    },
  })
  .handler(async ({ input, context }) => {
    const requestId = context.requestId
    const email = input.email.trim().toLowerCase()
    const ip = clientIp(context.headers)

    const ipVerdict = await checkIpLimit(ip, 5, 60_000, "orpc:playbook-signup")
    if (!ipVerdict.allowed) {
      logger.warn("playbook_rate_limited", {
        requestId,
        resetSeconds: ipVerdict.resetSeconds,
      })
      throw new ORPCError("RATE_LIMITED", {
        status: 429,
        data: { retryAfterSeconds: ipVerdict.resetSeconds },
      })
    }

    const dedupVerdict = await checkEmailDedup(email)
    if (!dedupVerdict.allowed) {
      logger.info("playbook_duplicate_signup", { requestId })
      throw new ORPCError("DUPLICATE_SIGNUP", {
        status: 409,
        message: duplicateSignupMessage,
      })
    }

    let signupId: string | undefined
    try {
      const [created] = await db
        .insert(playbookSignups)
        .values({
          email,
          requestId,
          consentMarketing: input.consentMarketing ?? null,
        })
        .returning({ id: playbookSignups.id })
      signupId = created?.id
      if (!signupId) {
        logger.warn("playbook_signup_history_unavailable", {
          requestId,
          reason: "insert-returned-no-record",
        })
      }
    } catch {
      logger.warn("playbook_signup_history_unavailable", {
        requestId,
        reason: "insert-failed",
      })
    }

    if (input.consentMarketing === true) {
      const topicResult = await subscribeToPlaybookUpdates({ email })
      if (!topicResult.ok) {
        logger.warn("playbook_topic_subscribe_skipped", {
          requestId,
          reason: topicResult.reason,
        })
      }
    }

    const pdfUrl = new URL("/playbook.pdf", serverEnv.WEB_URL).toString()
    let sendResult: Awaited<ReturnType<typeof mailer.send>>
    try {
      sendResult = await mailer.send({
        to: email,
        subject: "Your playbook from DeesseJS",
        react: templates.PlaybookDownload({
          pdfUrl,
          consentMarketing: input.consentMarketing === true,
        }),
        ...(signupId ? { idempotencyKey: `playbook-pdf/${signupId}` } : {}),
      })
    } catch {
      await updateSendOutcome(signupId, "unknown", null, requestId)
      logger.warn("playbook_email_send_unknown", { requestId })
      throw new ORPCError("EMAIL_SEND_FAILED", { status: 502 })
    }

    if ("error" in sendResult) {
      const outcome = sendResult.outcome === "unknown" ? "unknown" : "failed"
      await updateSendOutcome(signupId, outcome, null, requestId)
      if (outcome === "unknown") {
        logger.warn("playbook_email_send_unknown", { requestId })
        throw new ORPCError("EMAIL_SEND_FAILED", { status: 502 })
      }
      logger.error(
        "playbook_email_send_failed",
        new Error("Playbook PDF delivery failed"),
        { requestId, delivery: "playbook_pdf" }
      )
      throw new ORPCError("EMAIL_SEND_FAILED", { status: 502 })
    }

    await updateSendOutcome(
      signupId,
      "accepted",
      sendResult.providerId ?? null,
      requestId
    )
    return { ok: true as const }
  })

async function updateSendOutcome(
  id: string | undefined,
  outcome: "accepted" | "failed" | "unknown",
  providerEmailId: string | null,
  requestId: string
) {
  if (!id) return
  try {
    await db
      .update(playbookSignups)
      .set({ emailStatus: outcome, providerEmailId })
      .where(eq(playbookSignups.id, id))
  } catch {
    logger.warn("playbook_signup_outcome_update_failed", {
      requestId,
      outcome,
    })
  }
}

const signupList = adminProcedure
  .input(
    z.object({
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).max(10_000).default(0),
    })
  )
  .output(
    z.object({
      signups: z.array(
        z.object({
          id: z.string().uuid(),
          email: z.string().email(),
          submittedAt: z.string().datetime(),
          requestId: z.string(),
          consentMarketing: z.boolean().nullable(),
          emailStatus: z.enum(["pending", "accepted", "failed", "unknown"]),
          providerEmailId: z.string().nullable(),
        })
      ),
      nextOffset: z.number().int().nullable(),
    })
  )
  .handler(async ({ input }) => {
    const rows = await db
      .select({
        id: playbookSignups.id,
        email: playbookSignups.email,
        submittedAt: playbookSignups.submittedAt,
        requestId: playbookSignups.requestId,
        consentMarketing: playbookSignups.consentMarketing,
        emailStatus: playbookSignups.emailStatus,
        providerEmailId: playbookSignups.providerEmailId,
      })
      .from(playbookSignups)
      .orderBy(desc(playbookSignups.submittedAt), desc(playbookSignups.id))
      .limit(input.limit + 1)
      .offset(input.offset)
    const hasMore = rows.length > input.limit
    return {
      signups: (hasMore ? rows.slice(0, input.limit) : rows).map((row) => ({
        ...row,
        submittedAt: row.submittedAt.toISOString(),
      })),
      nextOffset: hasMore ? input.offset + input.limit : null,
    }
  })

export const playbookRouter = { signup }
export const adminPlaybookSignupsRouter = { list: signupList }
