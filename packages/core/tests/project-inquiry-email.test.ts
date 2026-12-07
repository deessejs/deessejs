import { beforeEach, describe, expect, it, vi } from "vitest"

const { mailerSend } = vi.hoisted(() => ({
  mailerSend: vi.fn(),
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

import { sendProjectInquiryEmails } from "../src/project-inquiries/email.js"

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
  })

  it("awaits both email provider calls concurrently", async () => {
    const resolveSends: Array<(result: { id: string }) => void> = []
    mailerSend.mockImplementation(
      () => new Promise((resolve) => resolveSends.push(resolve)),
    )

    const onFailure = vi.fn()
    const delivery = sendProjectInquiryEmails(
      inquiry,
      "inquiry-1",
      "request-1",
      onFailure
    )

    expect(mailerSend).toHaveBeenCalledTimes(2)
    expect(resolveSends).toHaveLength(2)
    resolveSends.forEach((resolve) => resolve({ id: "email-1" }))
    await expect(delivery).resolves.toBeUndefined()
    expect(onFailure).not.toHaveBeenCalled()
  })

  it("logs provider errors for manual resend and resolves without rejecting", async () => {
    mailerSend
      .mockResolvedValueOnce({ error: "Provider rejected acknowledgement" })
      .mockRejectedValueOnce(new Error("Provider unavailable"))

    const onFailure = vi.fn()
    await expect(
      sendProjectInquiryEmails(inquiry, "inquiry-2", "request-2", onFailure)
    ).resolves.toBeUndefined()

    expect(onFailure).toHaveBeenCalledTimes(2)
    const loggedKinds = onFailure.mock.calls
      .map(([, context]) => context.kind)
      .sort()
    expect(loggedKinds).toEqual(["acknowledgement", "support_notification"])
    expect(onFailure).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({
        requestId: "request-2",
        inquiryId: "inquiry-2",
        manualResendRequired: true,
      }),
    )
  })
})
