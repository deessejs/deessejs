import { randomUUID } from "node:crypto"
import { and, asc, eq, lte, or, sql } from "drizzle-orm"
import {
  db,
  projectInquiryEmailOutbox,
  projectInquiries,
} from "@workspace/database"
import { mailer, templates } from "@workspace/email"
import { serverEnv } from "@workspace/env/server"
import {
  PROJECT_INQUIRY_EMAIL_OUTBOX_BATCH_SIZE,
  PROJECT_INQUIRY_EMAIL_OUTBOX_LEASE_MS,
  PROJECT_INQUIRY_EMAIL_OUTBOX_MAX_ATTEMPTS,
  projectInquiryEmailRetryAt,
} from "./project-inquiry-email-outbox-policy.js"

type ClaimedEmail = { id: string; claimToken: string }

async function claimBatch(now: Date): Promise<ClaimedEmail[]> {
  return db.transaction(async (tx) => {
    const due = await tx
      .select({ id: projectInquiryEmailOutbox.id })
      .from(projectInquiryEmailOutbox)
      .where(
        or(
          and(
            eq(projectInquiryEmailOutbox.state, "pending"),
            lte(projectInquiryEmailOutbox.nextAttemptAt, now)
          ),
          and(
            eq(projectInquiryEmailOutbox.state, "processing"),
            lte(projectInquiryEmailOutbox.lockedUntil, now)
          )
        )
      )
      .orderBy(asc(projectInquiryEmailOutbox.nextAttemptAt))
      .limit(PROJECT_INQUIRY_EMAIL_OUTBOX_BATCH_SIZE)
      .for("update")

    const claimed: ClaimedEmail[] = []
    for (const row of due) {
      const claimToken = randomUUID()
      const [updated] = await tx
        .update(projectInquiryEmailOutbox)
        .set({
          state: "processing",
          attempts: sql`${projectInquiryEmailOutbox.attempts} + 1`,
          claimToken,
          lockedUntil: new Date(
            now.getTime() + PROJECT_INQUIRY_EMAIL_OUTBOX_LEASE_MS,
          ),
        })
        .where(eq(projectInquiryEmailOutbox.id, row.id))
        .returning({ id: projectInquiryEmailOutbox.id })
      if (updated) claimed.push({ id: updated.id, claimToken })
    }
    return claimed
  })
}

async function deliver({ id, claimToken }: ClaimedEmail, now: Date) {
  const [job] = await db
    .select({
      kind: projectInquiryEmailOutbox.kind,
      attempts: projectInquiryEmailOutbox.attempts,
      inquiryId: projectInquiries.id,
      fullName: projectInquiries.fullName,
      workEmail: projectInquiries.workEmail,
      projectTypes: projectInquiries.projectTypes,
      message: projectInquiries.message,
      companyName: projectInquiries.companyName,
      companySize: projectInquiries.companySize,
      companyWebsite: projectInquiries.companyWebsite,
    })
    .from(projectInquiryEmailOutbox)
    .innerJoin(
      projectInquiries,
      eq(projectInquiries.id, projectInquiryEmailOutbox.inquiryId)
    )
    .where(
      and(
        eq(projectInquiryEmailOutbox.id, id),
        eq(projectInquiryEmailOutbox.claimToken, claimToken)
      )
    )
    .limit(1)

  if (!job) return "stale"

  const emailValues = { ...job, inquiryId: job.inquiryId }
  const notification =
    job.kind === "acknowledgement"
      ? {
          to: job.workEmail,
          subject: "We received your DeesseJS project inquiry",
          react: templates.ProjectInquiryAcknowledgement(emailValues),
        }
      : {
          to: serverEnv.PROJECT_INQUIRY_SUPPORT_EMAIL,
          subject: `New project inquiry from ${job.fullName}`,
          replyTo: job.workEmail,
          react: templates.ProjectInquiryNotification(emailValues),
        }

  let failure: string | undefined
  try {
    const result = await mailer.send({
      ...notification,
      idempotencyKey: `project-inquiry-${id}`,
    })
    if ("error" in result) failure = result.error
  } catch (error) {
    failure = error instanceof Error ? error.message : String(error)
  }

  if (!failure) {
    await db
      .update(projectInquiryEmailOutbox)
      .set({
        state: "sent",
        sentAt: now,
        claimToken: null,
        lockedUntil: null,
        lastError: null,
      })
      .where(
        and(
          eq(projectInquiryEmailOutbox.id, id),
          eq(projectInquiryEmailOutbox.claimToken, claimToken)
        )
      )
    return "sent"
  }

  const permanentlyFailed =
    job.attempts >= PROJECT_INQUIRY_EMAIL_OUTBOX_MAX_ATTEMPTS
  await db
    .update(projectInquiryEmailOutbox)
    .set({
      state: permanentlyFailed ? "failed" : "pending",
      nextAttemptAt: projectInquiryEmailRetryAt(now, job.attempts),
      claimToken: null,
      lockedUntil: null,
      lastError: failure.slice(0, 2_000),
    })
    .where(
      and(
        eq(projectInquiryEmailOutbox.id, id),
        eq(projectInquiryEmailOutbox.claimToken, claimToken)
      )
    )
  console.error("[project-inquiry-outbox] notification failed", {
    outboxId: id,
    inquiryId: job.inquiryId,
    kind: job.kind,
    attempt: job.attempts,
    permanentlyFailed,
    error: failure,
  })
  return permanentlyFailed ? "failed" : "retrying"
}

export async function processProjectInquiryEmailOutbox() {
  const now = new Date()
  const claimed = await claimBatch(now)
  const results = await Promise.all(claimed.map((email) => deliver(email, now)))
  return {
    claimed: claimed.length,
    sent: results.filter((result) => result === "sent").length,
    retrying: results.filter((result) => result === "retrying").length,
    failed: results.filter((result) => result === "failed").length,
  }
}
