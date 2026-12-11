import { beforeEach, describe, expect, it, vi } from "vitest"
import { subscribeToNewsletter } from "../src/contacts.js"

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  create: vi.fn(),
  listTopics: vi.fn(),
  env: {
    RESEND_API_KEY: "test-key",
    RESEND_NEWSLETTER_TOPIC_ID: "newsletter-topic",
  },
}))

vi.mock("resend", () => ({
  Resend: class {
    contacts = {
      get: mocks.get,
      create: mocks.create,
      topics: { list: mocks.listTopics },
    }
  },
}))
vi.mock("@workspace/env/server", () => ({ serverEnv: mocks.env }))

describe("subscribeToNewsletter", () => {
  beforeEach(() => {
    mocks.get.mockReset()
    mocks.create.mockReset()
    mocks.listTopics.mockReset()
  })

  it("creates a missing contact with only the newsletter topic opt-in", async () => {
    mocks.get.mockResolvedValue({ data: null, error: { statusCode: 404 } })
    mocks.create.mockResolvedValue({ data: { id: "contact-id" }, error: null })

    await expect(subscribeToNewsletter({ email: "person@example.com" })).resolves.toBe("subscribed")
    expect(mocks.create).toHaveBeenCalledWith({
      email: "person@example.com",
      topics: [{ id: "newsletter-topic", subscription: "opt_in" }],
    })
  })

  it("fails closed for globally unsubscribed contacts", async () => {
    mocks.get.mockResolvedValue({ data: { unsubscribed: true }, error: null })
    await expect(subscribeToNewsletter({ email: "person@example.com" })).resolves.toBe("unavailable")
    expect(mocks.listTopics).not.toHaveBeenCalled()
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it("is idempotent for a contact already opted into the newsletter topic", async () => {
    mocks.get.mockResolvedValue({ data: { unsubscribed: false }, error: null })
    mocks.listTopics.mockResolvedValue({
      data: { data: [{ id: "newsletter-topic", subscription: "opt_in" }] },
      error: null,
    })
    await expect(subscribeToNewsletter({ email: "person@example.com" })).resolves.toBe("already_subscribed")
  })

  it("does not change existing topic opt-outs or ambiguous topic state", async () => {
    mocks.get.mockResolvedValue({ data: { unsubscribed: false }, error: null })
    mocks.listTopics.mockResolvedValue({
      data: { data: [{ id: "newsletter-topic", subscription: "opt_out" }] },
      error: null,
    })
    await expect(subscribeToNewsletter({ email: "person@example.com" })).resolves.toBe("unavailable")
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it("fails closed when newsletter topic configuration is missing", async () => {
    mocks.env.RESEND_NEWSLETTER_TOPIC_ID = ""
    await expect(subscribeToNewsletter({ email: "person@example.com" })).resolves.toBe("unavailable")
    expect(mocks.get).not.toHaveBeenCalled()
    mocks.env.RESEND_NEWSLETTER_TOPIC_ID = "newsletter-topic"
  })

  it("fails closed when provider state cannot be retrieved", async () => {
    mocks.get.mockRejectedValue(new Error("provider error"))
    await expect(subscribeToNewsletter({ email: "person@example.com" })).resolves.toBe("unavailable")
    expect(mocks.create).not.toHaveBeenCalled()
  })
})
