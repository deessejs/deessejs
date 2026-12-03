import { beforeEach, describe, expect, it, vi } from "vitest"

const { getSession, requestHeaders } = vi.hoisted(() => ({
  getSession: vi.fn(),
  requestHeaders: vi
    .fn()
    .mockResolvedValue(new Headers({ cookie: "session=1" })),
}))

vi.mock("@workspace/auth", () => ({
  auth: { api: { getSession } },
}))

vi.mock("next/headers", () => ({
  headers: requestHeaders,
}))

import { getCurrentAdmin } from "../lib/admin-auth"

beforeEach(() => {
  vi.clearAllMocks()
})

describe("getCurrentAdmin", () => {
  it("returns the authenticated global admin from the server session", async () => {
    getSession.mockResolvedValue({
      session: { id: "session-1" },
      user: { id: "admin-1", role: "admin" },
    })

    await expect(getCurrentAdmin()).resolves.toEqual({ userId: "admin-1" })
    expect(getSession).toHaveBeenCalledWith({
      headers: expect.any(Headers),
    })
  })

  it("rejects an authenticated ordinary user as a global admin", async () => {
    getSession.mockResolvedValue({
      session: { id: "session-2" },
      user: { id: "user-1", role: "user" },
    })

    await expect(getCurrentAdmin()).resolves.toBeNull()
  })

  it("rejects anonymous and malformed session values", async () => {
    getSession.mockResolvedValueOnce(null).mockResolvedValueOnce({
      session: { id: "session-3" },
      user: { id: "user-2", role: ["admin"] },
    })

    await expect(getCurrentAdmin()).resolves.toBeNull()
    await expect(getCurrentAdmin()).resolves.toBeNull()
  })
})
