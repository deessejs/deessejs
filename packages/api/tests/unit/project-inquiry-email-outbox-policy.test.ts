import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import {
  PROJECT_INQUIRY_EMAIL_OUTBOX_BATCH_SIZE,
  PROJECT_INQUIRY_EMAIL_OUTBOX_LEASE_MS,
  PROJECT_INQUIRY_EMAIL_OUTBOX_MAX_ATTEMPTS,
  projectInquiryEmailRetryAt,
} from "../../src/core/project-inquiry-email-outbox-policy.js"

describe("project inquiry email outbox policy", () => {
  it("keeps Vercel scheduled dispatch at a supported every-minute cadence", () => {
    const configPath = new URL(
      "../../../../apps/app/vercel.json",
      import.meta.url
    )
    const config = JSON.parse(readFileSync(configPath, "utf8")) as {
      crons: Array<{ path: string; schedule: string }>
    }
    const outboxCron = config.crons.find((cron) =>
      cron.path.endsWith("/internal/project-inquiries/email-outbox")
    )

    expect(outboxCron?.schedule).toBe("* * * * *")
  })

  it("bounds each claim and retains the lease and maximum-attempt policy", () => {
    expect(PROJECT_INQUIRY_EMAIL_OUTBOX_BATCH_SIZE).toBe(10)
    expect(PROJECT_INQUIRY_EMAIL_OUTBOX_LEASE_MS).toBe(15 * 60 * 1_000)
    expect(PROJECT_INQUIRY_EMAIL_OUTBOX_MAX_ATTEMPTS).toBe(8)
  })

  it("uses exponential retry delays capped at twelve hours", () => {
    const now = new Date("2026-12-01T12:00:00.000Z")

    expect(projectInquiryEmailRetryAt(now, 1)).toEqual(
      new Date("2026-12-01T12:05:00.000Z")
    )
    expect(projectInquiryEmailRetryAt(now, 3)).toEqual(
      new Date("2026-12-01T12:20:00.000Z")
    )
    expect(projectInquiryEmailRetryAt(now, 12)).toEqual(
      new Date("2026-12-02T00:00:00.000Z")
    )
  })
})
