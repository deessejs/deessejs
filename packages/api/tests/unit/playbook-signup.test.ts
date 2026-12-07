import { beforeEach, describe, expect, it, vi } from "vitest"
import { call } from "@orpc/server"

import { signup } from "../../src/orpc/routes/playbook.js"
import type { BaseContext } from "../../src/orpc/base-context.js"

/**
 * The email package is mocked wholesale: the Resend call and the
 * mailer are the two boundaries this suite cares about, and mocking
 * them keeps the test off the network and lets it assert on exactly
 * what the route sent.
 */
const {
  subscribeToPlaybookUpdates,
  mailerSend,
  envMock,
  loggerWarn,
  loggerError,
  loggerInfo,
  dbInsert,
  dbUpdate,
  updateSet,
  updateWhere,
  checkEmailDedup,
  checkIpLimit,
  clientIp,
  eventOrder,
  insertedValues,
} = vi.hoisted(() => ({
  subscribeToPlaybookUpdates: vi.fn(),
  mailerSend: vi.fn(),
  envMock: { WEB_URL: "https://deessejs.com" },
  loggerWarn: vi.fn(),
  loggerError: vi.fn(),
  loggerInfo: vi.fn(),
  dbInsert: vi.fn(),
  dbUpdate: vi.fn(),
  updateSet: vi.fn(),
  updateWhere: vi.fn(),
  checkEmailDedup: vi.fn(),
  checkIpLimit: vi.fn(),
  clientIp: vi.fn(),
  eventOrder: [] as string[],
  insertedValues: [] as unknown[],
}))

vi.mock("@workspace/email", () => ({
  subscribeToPlaybookUpdates,
  mailer: { send: mailerSend },
  templates: { PlaybookDownload: (props: unknown) => props },
}))

vi.mock("@workspace/env/server", () => ({ serverEnv: envMock }))

vi.mock("@workspace/database", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@workspace/database")>()
  return {
    ...actual,
    db: { insert: dbInsert, update: dbUpdate },
  }
})

vi.mock("../../src/orpc/middleware/rate-limit.js", () => ({
  checkEmailDedup,
  checkIpLimit,
  clientIp,
}))

vi.mock("../../src/constants/logger.js", () => ({
  logger: { info: loggerInfo, warn: loggerWarn, error: loggerError },
}))

/**
 * The rate limit and the email dedup are in-memory and module-level,
 * so each case uses its own IP and its own address.
 */
let caseIndex = 0

const contextFor = (): BaseContext => {
  caseIndex += 1
  return {
    headers: new Headers({
      "x-forwarded-for": `203.0.113.${caseIndex}`,
    }),
    user: null,
    session: null,
    requestId: `req_test_${caseIndex}`,
  }
}

const signupWith = async (input: {
  email: string
  consentMarketing?: boolean
}) => call(signup, input, { context: contextFor() })

describe("playbook signup: consent and delivery are independent", () => {
  beforeEach(() => {
    subscribeToPlaybookUpdates.mockReset()
    mailerSend.mockReset()
    loggerWarn.mockReset()
    loggerError.mockReset()
    loggerInfo.mockReset()
    dbInsert.mockReset()
    dbUpdate.mockReset()
    updateSet.mockReset()
    updateWhere.mockReset()
    checkEmailDedup.mockReset()
    checkIpLimit.mockReset()
    clientIp.mockReset()
    eventOrder.length = 0
    insertedValues.length = 0
    subscribeToPlaybookUpdates.mockResolvedValue({ ok: true })
    mailerSend.mockResolvedValue({ id: "email_1" })
    checkIpLimit.mockResolvedValue({
      allowed: true,
      remaining: 4,
      resetSeconds: 60,
    })
    checkEmailDedup.mockResolvedValue({ allowed: true, sinceLastMs: -1 })
    clientIp.mockReturnValue("203.0.113.1")
    updateWhere.mockImplementation(async () => {
      eventOrder.push("updated")
    })
    updateSet.mockImplementation(() => ({ where: updateWhere }))
    dbInsert.mockImplementation(() => ({
      values: vi.fn((values: unknown) => {
        eventOrder.push("inserted")
        insertedValues.push(values)
        return {
          returning: vi.fn(async () => [
            { id: "87e5d758-8c91-44b3-b89f-64bb6173b31b" },
          ]),
        }
      }),
    }))
    dbUpdate.mockImplementation(() => ({ set: updateSet }))
    mailerSend.mockImplementation(async () => {
      eventOrder.push("sent")
      return { id: "email_1", providerId: "email_1" }
    })
  })

  it("records the submission before sending and preserves omitted consent", async () => {
    const result = await signupWith({
      email: "Reader@Example.com",
    })

    expect(result).toEqual({ ok: true })
    expect(subscribeToPlaybookUpdates).not.toHaveBeenCalled()
    expect(mailerSend).toHaveBeenCalledTimes(1)
    expect(eventOrder).toEqual(["inserted", "sent", "updated"])
    expect(dbInsert.mock.calls[0]?.[0]).toBeDefined()
    expect(insertedValues[0]).toMatchObject({
      email: "reader@example.com",
      requestId: expect.stringMatching(/^req_test_/),
      consentMarketing: null,
    })
    expect(mailerSend.mock.calls[0]?.[0]).toMatchObject({
      to: "reader@example.com",
      idempotencyKey: "playbook-pdf/87e5d758-8c91-44b3-b89f-64bb6173b31b",
    })
    expect(updateSet).toHaveBeenCalledWith({
      emailStatus: "accepted",
      providerEmailId: "email_1",
    })
  })

  it("subscribes the contact to the topic when the visitor consented", async () => {
    const result = await signupWith({
      email: "consent@example.com",
      consentMarketing: true,
    })

    expect(result).toEqual({ ok: true })
    expect(subscribeToPlaybookUpdates).toHaveBeenCalledTimes(1)
    expect(subscribeToPlaybookUpdates).toHaveBeenCalledWith({
      email: "consent@example.com",
    })
  })

  it("still sends the PDF when the topic subscription fails", async () => {
    subscribeToPlaybookUpdates.mockResolvedValue({
      ok: false,
      reason: "api_error",
      error: "topic not found",
    })

    const result = await signupWith({
      email: "failing@example.com",
      consentMarketing: true,
    })

    // The PDF is the requested service, so a Resend failure cannot
    // block it. The failure is logged, not thrown.
    expect(result).toEqual({ ok: true })
    expect(mailerSend).toHaveBeenCalledTimes(1)
    expect(loggerWarn).toHaveBeenCalledWith(
      "playbook_topic_subscribe_skipped",
      expect.objectContaining({ reason: "api_error" })
    )
  })

  it("sends the PDF without an application-version provider tag", async () => {
    await signupWith({
      email: "reader@example.com",
      consentMarketing: false,
    })

    const args = mailerSend.mock.calls[0]?.[0] as {
      to: string
      subject: string
      react: { pdfUrl: string; consentMarketing: boolean }
      tags?: Array<{ name: string; value: string }>
    }
    expect(args.to).toBe("reader@example.com")
    expect(args.subject).toBe("Your playbook from DeesseJS")
    expect(args.react.pdfUrl).toBe("https://deessejs.com/playbook.pdf")
    expect(args.react.consentMarketing).toBe(false)
    expect(args.tags).toBeUndefined()
  })

  it("records definitive provider rejection before returning an error", async () => {
    mailerSend.mockResolvedValue({ error: "provider rejected the message" })

    await expect(
      signupWith({
        email: "failed@example.com",
        consentMarketing: false,
      })
    ).rejects.toMatchObject({ code: "EMAIL_SEND_FAILED" })

    expect(loggerError).toHaveBeenCalledWith(
      "playbook_email_send_failed",
      expect.objectContaining({ message: "Playbook PDF delivery failed" }),
      {
        requestId: expect.stringMatching(/^req_test_/),
        delivery: "playbook_pdf",
      }
    )
    expect(updateWhere).toHaveBeenCalled()
    expect(loggerError.mock.calls.flat().join(" ")).not.toContain(
      "failed@example.com"
    )
  })

  it("fails open when history storage is unavailable and still sends the PDF", async () => {
    dbInsert.mockImplementationOnce(() => {
      throw new Error("database unavailable")
    })

    await expect(
      signupWith({ email: "reader@example.com", consentMarketing: false })
    ).resolves.toEqual({ ok: true })

    expect(mailerSend).toHaveBeenCalledTimes(1)
    expect(mailerSend.mock.calls[0]?.[0]).not.toHaveProperty("idempotencyKey")
    expect(loggerWarn).toHaveBeenCalledWith(
      "playbook_signup_history_unavailable",
      {
        requestId: expect.stringMatching(/^req_test_/),
        reason: "insert-failed",
      }
    )
  })

  it("returns provider acceptance if saving the outcome fails, avoiding client retry", async () => {
    updateWhere.mockRejectedValueOnce(new Error("database unavailable"))

    await expect(
      signupWith({ email: "accepted@example.com", consentMarketing: false })
    ).resolves.toEqual({ ok: true })

    expect(mailerSend).toHaveBeenCalledTimes(1)
    expect(loggerWarn).toHaveBeenCalledWith(
      "playbook_signup_outcome_update_failed",
      expect.objectContaining({ outcome: "accepted" })
    )
  })

  it("records an ambiguous provider exception as unknown", async () => {
    mailerSend.mockRejectedValueOnce(new Error("connection reset"))

    await expect(
      signupWith({ email: "unknown@example.com", consentMarketing: false })
    ).rejects.toMatchObject({ code: "EMAIL_SEND_FAILED" })

    expect(updateSet).toHaveBeenCalledWith({
      emailStatus: "unknown",
      providerEmailId: null,
    })
    expect(loggerWarn).toHaveBeenCalledWith("playbook_email_send_unknown", {
      requestId: expect.stringMatching(/^req_test_/),
    })
  })

  it("does not claim the PDF was sent when an email dedup marker exists", async () => {
    checkEmailDedup.mockResolvedValueOnce({ allowed: false, sinceLastMs: 100 })

    await expect(
      signupWith({ email: "duplicate@example.com", consentMarketing: false })
    ).rejects.toMatchObject({
      code: "DUPLICATE_SIGNUP",
      message:
        "We recently received a request for this email. Please wait a minute before trying again.",
    })

    expect(dbInsert).not.toHaveBeenCalled()
    expect(mailerSend).not.toHaveBeenCalled()
  })
})
