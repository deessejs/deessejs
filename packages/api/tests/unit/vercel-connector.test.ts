import { afterEach, describe, expect, it, vi } from "vitest"

import {
  createVercelConnector,
  exchangeVercelAuthorizationCode,
  identifyVercelAccount,
  requestVercelInstallationToken,
  VercelAuthorizationError,
  VercelRequestError,
} from "../../src/core/integrations/vercel.js"

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("Vercel connector", () => {
  it("exchanges authorization codes and validates the response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({
        access_token: "token",
        installation_id: "icfg_123",
        team_id: "team_123",
        user_id: "user_123",
      })
    )
    vi.stubGlobal("fetch", fetchMock)

    const result = await exchangeVercelAuthorizationCode({
      code: "one-time-code",
      redirectUri: "https://app.example/api/v1/vercel/oauth/callback",
      credentials: { clientId: "client", clientSecret: "secret" },
    })

    expect(result.installation_id).toBe("icfg_123")
    const [, request] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(request.cache).toBe("no-store")
    expect(
      new URLSearchParams(request.body as URLSearchParams).get("code")
    ).toBe("one-time-code")

    fetchMock.mockResolvedValueOnce(Response.json({ access_token: "token" }, { status: 401 }))
    await expect(
      exchangeVercelAuthorizationCode({
        code: "bad-code",
        redirectUri: "https://app.example/api/v1/vercel/oauth/callback",
        credentials: { clientId: "client", clientSecret: "secret" },
      })
    ).rejects.toThrow("Vercel authorization could not be exchanged")
  })

  it("requests installation tokens and identifies team and personal accounts", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ access_token: "short-token" }))
      .mockResolvedValueOnce(Response.json({ name: "Acme" }))
      .mockResolvedValueOnce(Response.json({ username: "jane" }))
    vi.stubGlobal("fetch", fetchMock)

    await expect(
      requestVercelInstallationToken("icfg_123", {
        clientId: "client",
        clientSecret: "secret",
      })
    ).resolves.toBe("short-token")
    await expect(
      identifyVercelAccount({
        accessToken: "short-token",
        teamId: "team/123",
        userId: "user_123",
      })
    ).resolves.toEqual({ accountId: "team/123", accountName: "Acme" })
    await expect(
      identifyVercelAccount({
        accessToken: "short-token",
        teamId: null,
        userId: "user_123",
      })
    ).resolves.toEqual({ accountId: "user_123", accountName: "jane" })

    expect(fetchMock.mock.calls[1]?.[0]).toBe(
      "https://api.vercel.com/v2/teams/team%2F123"
    )
    expect(fetchMock.mock.calls[2]?.[0]).toBe("https://api.vercel.com/v2/user")
  })

  it("paginates team projects and classifies provider errors", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ access_token: "short-token" }))
      .mockResolvedValueOnce(
        Response.json({
          projects: [{ id: "prj_1", name: "one" }],
          pagination: { next: 123 },
        })
      )
      .mockResolvedValueOnce(
        Response.json({ projects: [{ id: "prj_2", name: "two" }] })
      )
    vi.stubGlobal("fetch", fetchMock)

    const projects = await createVercelConnector({
      clientId: "client",
      clientSecret: "secret",
    }).listProjects({ configurationId: "icfg_123", teamId: "team_123" })

    expect(projects).toEqual([
      { id: "prj_1", name: "one" },
      { id: "prj_2", name: "two" },
    ])
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("teamId=team_123")
    expect(String(fetchMock.mock.calls[2]?.[0])).toContain("until=123")

    fetchMock.mockReset()
    fetchMock
      .mockResolvedValueOnce(Response.json({ access_token: "short-token" }))
      .mockResolvedValueOnce(Response.json({}, { status: 403 }))
    await expect(
      createVercelConnector({ clientId: "client", clientSecret: "secret" })
        .listProjects({ configurationId: "icfg_123", teamId: null })
    ).rejects.toBeInstanceOf(VercelAuthorizationError)

    fetchMock.mockReset()
    fetchMock
      .mockResolvedValueOnce(Response.json({ access_token: "short-token" }))
      .mockResolvedValueOnce(Response.json({ projects: [{ id: "missing-name" }] }))
    await expect(
      createVercelConnector({ clientId: "client", clientSecret: "secret" })
        .listProjects({ configurationId: "icfg_123", teamId: null })
    ).rejects.toBeInstanceOf(VercelRequestError)
  })
})
