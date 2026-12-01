export const PROJECT_INQUIRY_EMAIL_OUTBOX_BATCH_SIZE = 10
export const PROJECT_INQUIRY_EMAIL_OUTBOX_MAX_ATTEMPTS = 8
export const PROJECT_INQUIRY_EMAIL_OUTBOX_LEASE_MS = 15 * 60 * 1000

export function projectInquiryEmailRetryAt(now: Date, attempt: number): Date {
  const delayMs = Math.min(5 * 60_000 * 2 ** (attempt - 1), 12 * 60 * 60_000)
  return new Date(now.getTime() + delayMs)
}
