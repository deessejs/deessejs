import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { fetchMock, requestHeaders } = vi.hoisted(() => ({
  fetchMock: vi.fn(),
  requestHeaders: vi.fn(),
}))

vi.mock("next/headers", () => ({
  headers: requestHeaders,
}))

vi.mock("@/lib/app-config", () => ({
  APP_URL: "https://app.deessejs.com",
}))

import { getCurrentAdmin, isAdministrator } from "../lib/admin-auth"

const adminSession = {
  session: { id: "session-admin" },
  user: { id: "admin-1", email: "admin@example.test", role: "admin" },
}
const standardSession = {
  session: { id: "session-standard" },
  user: { id: "user-1", email: "user@example.test", role: "user" },
}

function sessionResponse(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body }
}

function requestHeadersFor(
  values: Record<string, string> = {
    host: "localhost:3002",
    cookie: "session=1",
  }
) {
  requestHeaders.mockResolvedValue(new Headers(values))
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubEnv("VERCEL_ENV", "development")
  vi.stubEnv("PORT", "3002")
  requestHeadersFor()
  fetchMock.mockResolvedValue(sessionResponse(adminSession))
  vi.stubGlobal("fetch", fetchMock)
})

describe("isAdministrator", () => {
  it("grants administration only to the exact admin role", () => {
    expect(isAdministrator({ role: "admin" })).toBe(true)
  })

  it("denies every other role value, including multi-role and malformed tokens", () => {
    expect(isAdministrator({ role: "user" })).toBe(false)
    expect(isAdministrator({ role: "user,admin" })).toBe(false)
    expect(isAdministrator({ role: "admin,user" })).toBe(false)
    expect(isAdministrator({ role: "user, admin" })).toBe(false)
    expect(isAdministrator({ role: "administrator" })).toBe(false)
    expect(isAdministrator({ role: "Admin" })).toBe(false)
    expect(isAdministrator({ role: null })).toBe(false)
    expect(isAdministrator({})).toBe(false)
  })
})

describe("getCurrentAdmin", () => {
  it("uses the current local Next port to return the global admin", async () => {
    await expect(getCurrentAdmin()).resolves.toEqual({ userId: "admin-1" })

    const [url, options] = fetchMock.mock.calls[0] ?? []
    expect(String(url)).toBe("http://localhost:3002/api/v1/auth/get-session")
    expect(options).toEqual({
      headers: { cookie: "session=1" },
      cache: "no-store",
    })
  })

  it("hides admin UI and keeps the route guard's 404 for a standard user", async () => {
    fetchMock.mockResolvedValue(sessionResponse(standardSession))

    await expect(getCurrentAdmin()).resolves.toBeNull()
  })

  it("does not return an admin for a multi-role session", async () => {
    fetchMock.mockResolvedValue(sessionResponse({ ...standardSession, user: { ...standardSession.user, role: "user,admin" } }))

    await expect(getCurrentAdmin()).resolves.toBeNull()
  })

  it("treats an anonymous session response as signed out", async () => {
    fetchMock.mockResolvedValue(sessionResponse(null))

    await expect(getCurrentAdmin()).resolves.toBeNull()
  })

  it("keeps an HTTP 404 from the session endpoint distinct from anonymous and Next notFound", async () => {
    fetchMock.mockResolvedValue(sessionResponse(null, 404))

    await expect(getCurrentAdmin()).rejects.toThrow(
      "The auth session endpoint returned HTTP 404."
    )
  })

  it("fails closed for malformed session payloads", async () => {
    fetchMock.mockResolvedValue(
      sessionResponse({
        session: { id: "session-malformed" },
        user: { id: "user-2", role: ["admin"] },
      })
    )

    await expect(getCurrentAdmin()).resolves.toBeNull()
  })

  it("does not return an admin when the HTTP request fails", async () => {
    fetchMock.mockRejectedValue(new Error("API unavailable"))

    await expect(getCurrentAdmin()).rejects.toThrow("API unavailable")
  })

  it("does not cache a session between calls", async () => {
    fetchMock
      .mockResolvedValueOnce(sessionResponse(adminSession))
      .mockResolvedValueOnce(sessionResponse(standardSession))

    await expect(getCurrentAdmin()).resolves.toEqual({ userId: "admin-1" })
    await expect(getCurrentAdmin()).resolves.toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it("uses the request host only when it matches this preview's trusted app host", async () => {
    const previewHost =
      "deessejs-app-feature-commit-aliiibenns-projects.vercel.app"
    vi.stubEnv("VERCEL_ENV", "preview")
    vi.stubEnv("VERCEL_URL", previewHost)
    vi.stubEnv(
      "VERCEL_BRANCH_URL",
      "deessejs-app-git-feature-aliiibenns-projects.vercel.app"
    )
    requestHeadersFor({
      host: previewHost,
      "x-forwarded-host": "attacker.example",
      cookie: "session=preview-session",
    })

    await expect(getCurrentAdmin()).resolves.toEqual({ userId: "admin-1" })

    const [url, options] = fetchMock.mock.calls[0] ?? []
    expect(String(url)).toBe(`https://${previewHost}/api/v1/auth/get-session`)
    expect(options).toEqual({
      headers: { cookie: "session=preview-session" },
      cache: "no-store",
    })
  })

  it("uses the canonical staging host only for the configured staging deployment", async () => {
    vi.stubEnv("VERCEL_ENV", "preview")
    vi.stubEnv("VERCEL_GIT_COMMIT_REF", "staging")
    requestHeadersFor({
      host: "staging-app.deessejs.com",
      "x-forwarded-host": "attacker.example",
      cookie: "session=staging-session",
    })

    await expect(getCurrentAdmin()).resolves.toEqual({ userId: "admin-1" })

    const [url, options] = fetchMock.mock.calls[0] ?? []
    expect(String(url)).toBe(
      "https://staging-app.deessejs.com/api/v1/auth/get-session"
    )
    expect(options).toEqual({
      headers: { cookie: "session=staging-session" },
      cache: "no-store",
    })
  })

  it("uses the configured app origin for production without trusting request hosts", async () => {
    vi.stubEnv("VERCEL_ENV", "production")
    requestHeadersFor({
      host: "attacker.example",
      "x-forwarded-host": "attacker.example",
      cookie: "session=1",
    })

    await expect(getCurrentAdmin()).resolves.toEqual({ userId: "admin-1" })
    const [url] = fetchMock.mock.calls[0] ?? []
    expect(String(url)).toBe("https://app.deessejs.com/api/v1/auth/get-session")
  })

  it("rejects an untrusted local host instead of using x-forwarded-host", async () => {
    requestHeadersFor({
      host: "attacker.example",
      "x-forwarded-host": "localhost:3002",
      cookie: "session=1",
    })

    await expect(getCurrentAdmin()).rejects.toThrow(
      "Cannot resolve a trusted DeesseJS local app origin. The Host header must match this Next.js server's loopback host and PORT."
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects another loopback port instead of forwarding the session cookie", async () => {
    requestHeadersFor({
      host: "localhost:4444",
      cookie: "session=1",
    })

    await expect(getCurrentAdmin()).rejects.toThrow(
      "Cannot resolve a trusted DeesseJS local app origin. The Host header must match this Next.js server's loopback host and PORT."
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("fails closed when Next has not supplied its selected PORT", async () => {
    vi.stubEnv("PORT", "")

    await expect(getCurrentAdmin()).rejects.toThrow(
      "Cannot resolve a trusted DeesseJS local app origin. The Host header must match this Next.js server's loopback host and PORT."
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects an untrusted preview host instead of falling back to production", async () => {
    vi.stubEnv("VERCEL_ENV", "preview")
    vi.stubEnv(
      "VERCEL_URL",
      "deessejs-app-feature-commit-aliiibenns-projects.vercel.app"
    )
    requestHeadersFor({
      host: "attacker.example",
      "x-forwarded-host":
        "deessejs-app-feature-commit-aliiibenns-projects.vercel.app",
      cookie: "session=preview-session",
    })

    await expect(getCurrentAdmin()).rejects.toThrow(
      "The Host header must exactly match VERCEL_URL or VERCEL_BRANCH_URL for this deployment, or the canonical staging host on the staging deployment."
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects the canonical staging host on another preview branch", async () => {
    vi.stubEnv("VERCEL_ENV", "preview")
    vi.stubEnv("VERCEL_GIT_COMMIT_REF", "feature")
    requestHeadersFor({
      host: "staging-app.deessejs.com",
      cookie: "session=preview-session",
    })

    await expect(getCurrentAdmin()).rejects.toThrow(
      "The Host header must exactly match VERCEL_URL or VERCEL_BRANCH_URL for this deployment, or the canonical staging host on the staging deployment."
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects production requests if the deployment environment is missing", async () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("VERCEL_ENV", "")

    await expect(getCurrentAdmin()).rejects.toThrow(
      "Cannot resolve a trusted DeesseJS app origin in production because VERCEL_ENV is unset or unsupported."
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
