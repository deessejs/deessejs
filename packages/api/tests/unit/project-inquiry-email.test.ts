import { beforeEach, describe, expect, it, vi } from "vitest"

const { mailerSend, loggerError } = vi.hoisted(() => ({
  mailerSend: vi.fn(),
  loggerError: vi.fn(),
}))

vi.mock("@workspace/email", () => ({
  mailer: { send: mailerSend },
  templates: {
    ProjectInquiryAcknowledgement: (props: unknown) => props,
    ProjectInquiryNotification: (props: unknown) => props,
  },
}))

vi.mock("@workspace/env/server", () => ({
  serverEnv: { PROJECT_INQUIRY_SUPPORT_EMAIL: "support@example.com" },
}))

vi.mock("../../src/constants/logger.js", () => ({
  logger: { error: loggerError },
}))

import { sendProjectInquiryEmails } from "../../src/core/project-inquiry-email.js"

const inquiry = {
  fullName: "Ada Lovelace",
  workEmail: "ada@example.com",
  projectTypes: ["saas"],
  message: "We need help building a new product.",
  companyName: "Analytical Engines",
  companySize: null,
  companyWebsite: null,
}

describe("project inquiry email delivery", () => {
  beforeEach(() => {
    mailerSend.mockReset()
    loggerError.mockReset()
  })

  it("awaits both email provider calls concurrently", async () => {
    const resolveSends: Array<(result: { id: string }) => void> = []
    mailerSend.mockImplementation(
      () => new Promise((resolve) => resolveSends.push(resolve)),
    )

    const delivery = sendProjectInquiryEmails(inquiry, "inquiry-1", "request-1")

    expect(mailerSend).toHaveBeenCalledTimes(2)
    expect(resolveSends).toHaveLength(2)
    resolveSends.forEach((resolve) => resolve({ id: "email-1" }))
    await expect(delivery).resolves.toBeUndefined()
    expect(loggerError).not.toHaveBeenCalled()
  })

  it("logs provider errors for manual resend and resolves without rejecting", async () => {
    mailerSend
      .mockResolvedValueOnce({ error: "Provider rejected acknowledgement" })
      .mockRejectedValueOnce(new Error("Provider unavailable"))

    await expect(
      sendProjectInquiryEmails(inquiry, "inquiry-2", "request-2"),
    ).resolves.toBeUndefined()

    expect(loggerError).toHaveBeenCalledTimes(2)
    const loggedKinds = loggerError.mock.calls
      .map(([, , context]) => context.kind)
      .sort()
    expect(loggedKinds).toEqual(["acknowledgement", "support_notification"])
    expect(loggerError).toHaveBeenCalledWith(
      "project_inquiry_email_delivery_failed",
      expect.any(Error),
      expect.objectContaining({
        requestId: "request-2",
        inquiryId: "inquiry-2",
        manualResendRequired: true,
      }),
    )
  })
})
