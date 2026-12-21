import { afterEach, describe, expect, it, vi } from "vitest"
import { ResendTransport } from "../src/transports/resend.js"

describe("Resend idempotency request boundary", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("sends the idempotency key as an HTTP header, not payload data", async () => {
    const idempotencyKey = "playbook-pdf/87e5d758-8c91-44b3-b89f-64bb6173b31b"
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, init?: RequestInit) => {
        const headers = new Headers(init?.headers)
        expect(headers.get("Idempotency-Key")).toBe(idempotencyKey)
        expect(JSON.parse(String(init?.body))).not.toHaveProperty("headers")
        return new Response(JSON.stringify({ id: "email_1" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      }
    )
    vi.stubGlobal("fetch", fetchMock)

    const transport = new ResendTransport({
      apiKey: "re_test_key",
      from: "DeesseJS <hello@example.com>",
    })
    const result = await transport.send({
      to: "reader@example.com",
      subject: "Your playbook",
      html: "<p>Your PDF is ready.</p>",
      idempotencyKey,
    })

    expect(result).toEqual({ id: "email_1", providerId: "email_1" })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it("marks an unresolved network failure as an unknown outcome", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("connection reset"))
    )
    const transport = new ResendTransport({
      apiKey: "re_test_key",
      from: "DeesseJS <hello@example.com>",
    })

    await expect(
      transport.send({
        to: "reader@example.com",
        subject: "Your playbook",
        html: "<p>Your PDF is ready.</p>",
        idempotencyKey: "playbook-pdf/87e5d758-8c91-44b3-b89f-64bb6173b31b",
      })
    ).resolves.toMatchObject({ outcome: "unknown" })
  })
})
