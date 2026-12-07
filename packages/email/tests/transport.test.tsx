import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Link, Html, Body } from "@react-email/components"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { ResendTransport } from "../src/transports/resend.js"

describe("mailer transport factory", () => {
  let logSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    logSpy = vi.spyOn(console, "log").mockImplementation(() => {})
  })

  afterEach(() => {
    logSpy.mockRestore()
    vi.resetModules()
  })

  it("uses ConsoleTransport by default (MAIL_TRANSPORT=console)", async () => {
    process.env.MAIL_TRANSPORT = "console"
    vi.resetModules()
    const { mailer } = await import("../src/transport.js")

    await mailer.send({
      to: "test@example.com",
      subject: "Verify your email",
      react: (
        <Html>
          <Body>
            <Link href="https://app.example.com/verify?token=abc">
              Verify your email
            </Link>
          </Body>
        </Html>
      ),
      tags: [{ name: "flow", value: "verify-email" }],
    })

    expect(logSpy).toHaveBeenCalled()
    const output = logSpy.mock.calls.flat().join("\n")
    expect(output).toContain("to:        [recipient redacted]")
    expect(output).not.toContain("test@example.com")
    expect(output).toContain("subject:   Verify your email")
    expect(output).toContain("https://app.example.com/verify?token=abc")
    expect(output).toContain("tags:      flow=verify-email")
  })

  it("returns an id on success", async () => {
    process.env.MAIL_TRANSPORT = "console"
    vi.resetModules()
    const { mailer } = await import("../src/transport.js")

    const result = await mailer.send({
      to: "x@y.com",
      subject: "s",
      react: null,
    })

    expect(result).toHaveProperty("id")
    expect((result as { id: string }).id).toMatch(/^console-/)
  })

  it("extracts the first URL from the rendered preview as primary link", async () => {
    process.env.MAIL_TRANSPORT = "console"
    vi.resetModules()
    const { mailer } = await import("../src/transport.js")

    await mailer.send({
      to: "u@example.com",
      subject: "Verify your email",
      react: (
        <Html>
          <Body>
            <Link href="https://app.example.com/verify?token=PRIMARY">
              Verify
            </Link>
            <Link href="https://app.example.com/about">About</Link>
          </Body>
        </Html>
      ),
    })

    const output = logSpy.mock.calls.flat().join("\n")
    expect(output).toContain("← copy me")
    expect(output).toContain("https://app.example.com/verify?token=PRIMARY")
    // The "about" link should still appear in the preview, just not as the
    // primary highlighted link.
    expect(output).toContain("https://app.example.com/about")
  })

  it("stores local agent email links privately instead of logging them", async () => {
    const worktreeRoot = mkdtempSync(path.join(tmpdir(), "deesse-mailbox-"))
    const mailboxFile = path.join(worktreeRoot, ".local", "mailbox.jsonl")
    const keys = [
      "NODE_ENV",
      "DEV_AGENT_WORKTREE_ROOT",
      "DEV_AGENT_WORKTREE_ID",
      "DEV_AGENT_MAILBOX_FILE",
      "MAIL_TRANSPORT",
    ] as const
    const previous = new Map(keys.map((key) => [key, process.env[key]]))
    const token = "private-verification-token"
    const verificationUrl = `http://localhost:48884/api/v1/auth/verify-email?token=${token}`

    try {
      process.env.NODE_ENV = "development"
      process.env.DEV_AGENT_WORKTREE_ROOT = worktreeRoot
      process.env.DEV_AGENT_WORKTREE_ID = "a".repeat(12)
      process.env.DEV_AGENT_MAILBOX_FILE = mailboxFile
      process.env.MAIL_TRANSPORT = "console"
      vi.resetModules()
      const { mailer } = await import("../src/transport.js")

      await mailer.send({
        to: "agent@example.test",
        subject: "Verify your email",
        react: (
          <Html>
            <Body>
              <Link href={verificationUrl}>Verify your email</Link>
            </Body>
          </Html>
        ),
      })

      const output = logSpy.mock.calls.flat().join("\n")
      expect(output).not.toContain(token)
      expect(output).not.toContain(verificationUrl)
      expect(output).toContain("[local email link stored privately]")
      expect(readFileSync(mailboxFile, "utf8")).toContain(verificationUrl)
    } finally {
      for (const key of keys) {
        const value = previous.get(key)
        if (value === undefined) delete process.env[key]
        else process.env[key] = value
      }
      rmSync(worktreeRoot, { recursive: true, force: true })
    }
  })

  it("does not throw when react tree is malformed (fallback to text)", async () => {
    process.env.MAIL_TRANSPORT = "console"
    vi.resetModules()
    const { mailer } = await import("../src/transport.js")

    // Pass an invalid react node (a function reference) — render should throw,
    // and ConsoleTransport should fall back to text.
    await expect(
      mailer.send({
        to: "u@example.com",
        subject: "test",
        react: "Plain text fallback" as unknown as React.ReactNode,
      })
    ).resolves.toMatchObject({ id: expect.stringMatching(/^console-/) })
  })
})

describe("sendAuthEmail (fire-and-forget wrapper)", () => {
  it("calls mailer.send without awaiting", async () => {
    const { sendAuthEmail, mailer } = await import("../src/index.js")
    const spy = vi.spyOn(mailer, "send").mockResolvedValue({ id: "spy" })

    await sendAuthEmail({
      to: "u@example.com",
      subject: "hi",
      react: null,
      tags: [{ name: "flow", value: "test" }],
    })

    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "u@example.com",
        subject: "hi",
        tags: [{ name: "flow", value: "test" }],
      })
    )
  })
})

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
