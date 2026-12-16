import { describe, expect, it, vi } from "vitest"
import { createVercelProjectAdapter } from "../src/integrations/vercel/projects.js"

const requestedAt = new Date(1_000)
const teamId = "team_operator"
const name = "deesse-project-uuid"
type FakeRequest = string | URL | Request

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

const ownedProject = {
  id: "prj_created",
  name,
  accountId: teamId,
  createdAt: 2_000,
  creator: { uid: "operator-user" },
}

describe("Vercel project adapter", () => {
  it("creates one empty project in the configured operator team", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = []
    const fetcher = vi.fn(async (url: FakeRequest, init?: RequestInit) => {
      const requestUrl = String(url)
      calls.push({ url: requestUrl, init })
      if (requestUrl.endsWith("/v2/user")) return response({ user: { id: "operator-user" } })
      if (requestUrl.includes("/v9/projects/")) return response({}, 404)
      if (requestUrl.includes("/v11/projects")) return response(ownedProject)
      throw new Error("Unexpected fake request")
    })
    const adapter = createVercelProjectAdapter({ token: "test-token", teamId, fetcher })

    await expect(adapter.ensureEmptyProject({ name, createRequestedAt: requestedAt }))
      .resolves.toEqual({ id: "prj_created", name, teamId })
    const createCall = calls.find((call) => call.url.includes("/v11/projects"))
    expect(createCall?.url).toContain(`teamId=${teamId}`)
    expect(JSON.parse(String(createCall?.init?.body))).toEqual({ name, framework: null })
  })

  it("reconciles an uncertain create when Vercel omits the optional project link", async () => {
    let lookup = 0
    const fetcher = vi.fn(async (url: FakeRequest) => {
      const requestUrl = String(url)
      if (requestUrl.endsWith("/v2/user")) return response({ user: { id: "operator-user" } })
      if (requestUrl.includes("/v9/projects/")) {
        lookup += 1
        return lookup === 1 ? response({}, 404) : response(ownedProject)
      }
      if (requestUrl.includes("/v11/projects")) throw new TypeError("connection closed")
      throw new Error("Unexpected fake request")
    })
    const adapter = createVercelProjectAdapter({ token: "test-token", teamId, fetcher })

    await expect(adapter.ensureEmptyProject({ name, createRequestedAt: requestedAt }))
      .resolves.toEqual({ id: "prj_created", name, teamId })
    expect(lookup).toBe(2)
    expect(fetcher.mock.calls.filter(([url]) => String(url).includes("/v11/projects"))).toHaveLength(1)
  })

  it("rejects a repository-linked project after an uncertain create without duplicating it", async () => {
    let lookup = 0
    const fetcher = vi.fn(async (url: FakeRequest) => {
      const requestUrl = String(url)
      if (requestUrl.endsWith("/v2/user")) return response({ user: { id: "operator-user" } })
      if (requestUrl.includes("/v9/projects/")) {
        lookup += 1
        return lookup === 1
          ? response({}, 404)
          : response({ ...ownedProject, link: { type: "github", repo: "owner/repo" } })
      }
      if (requestUrl.includes("/v11/projects")) throw new TypeError("connection closed")
      throw new Error("Unexpected fake request")
    })
    const adapter = createVercelProjectAdapter({ token: "test-token", teamId, fetcher })

    await expect(adapter.ensureEmptyProject({ name, createRequestedAt: requestedAt }))
      .rejects.toMatchObject({ code: "collision" })
    expect(lookup).toBe(2)
    expect(fetcher.mock.calls.filter(([url]) => String(url).includes("/v11/projects"))).toHaveLength(1)
  })

  it("converges concurrent attempts on one team-scoped project name", async () => {
    let initialLookups = 0
    let releaseLookups: (() => void) | undefined
    const bothLookups = new Promise<void>((resolve) => {
      releaseLookups = resolve
    })
    let createAttempts = 0
    const fetcher = vi.fn(async (url: FakeRequest) => {
      const requestUrl = String(url)
      if (requestUrl.endsWith("/v2/user")) return response({ user: { id: "operator-user" } })
      if (requestUrl.includes("/v9/projects/")) {
        initialLookups += 1
        if (initialLookups === 2) releaseLookups?.()
        await bothLookups
        return initialLookups <= 2 ? response({}, 404) : response(ownedProject)
      }
      if (requestUrl.includes("/v11/projects")) {
        createAttempts += 1
        if (createAttempts === 1) return response(ownedProject)
        return response({ error: "name already exists" }, 409)
      }
      throw new Error("Unexpected fake request")
    })
    const adapter = createVercelProjectAdapter({ token: "test-token", teamId, fetcher })

    const results = await Promise.all([
      adapter.ensureEmptyProject({ name, createRequestedAt: requestedAt }),
      adapter.ensureEmptyProject({ name, createRequestedAt: requestedAt }),
    ])

    expect(results).toEqual([
      { id: "prj_created", name, teamId },
      { id: "prj_created", name, teamId },
    ])
    expect(createAttempts).toBe(2)
  })

  it("stops on an unrelated project collision without creating or adopting it", async () => {
    const fetcher = vi.fn(async (url: FakeRequest) => {
      const requestUrl = String(url)
      if (requestUrl.endsWith("/v2/user")) return response({ user: { id: "operator-user" } })
      if (requestUrl.includes("/v9/projects/")) return response({ ...ownedProject, createdAt: 900 })
      throw new Error("The adapter must not attempt a create after a collision")
    })
    const adapter = createVercelProjectAdapter({ token: "test-token", teamId, fetcher })

    await expect(adapter.ensureEmptyProject({ name, createRequestedAt: requestedAt }))
      .rejects.toMatchObject({ code: "collision" })
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it("fails closed when the provider is not configured", async () => {
    const fetcher = vi.fn()
    const adapter = createVercelProjectAdapter({ fetcher })

    await expect(adapter.ensureEmptyProject({ name, createRequestedAt: requestedAt }))
      .rejects.toMatchObject({ code: "unconfigured" })
    expect(fetcher).not.toHaveBeenCalled()
  })

  it("keeps only the provider status for an HTTP failure", async () => {
    const fetcher = vi.fn(async (url: FakeRequest) => {
      const requestUrl = String(url)
      if (requestUrl.endsWith("/v2/user")) return response({ user: { id: "operator-user" } })
      return response({
        error: { code: "forbidden", message: "private response detail" },
        token: "must-not-be-retained",
      }, 403)
    })
    const adapter = createVercelProjectAdapter({ token: "test-token", teamId, fetcher })

    await expect(adapter.ensureEmptyProject({ name, createRequestedAt: requestedAt }))
      .rejects.toHaveProperty("diagnostic", {
        stage: "project_lookup",
        category: "http",
        providerStatus: 403,
      })
  })

  it("classifies timeout, network, and response-shape failures without error text", async () => {
    const timeoutAdapter = createVercelProjectAdapter({
      token: "test-token",
      teamId,
      fetcher: vi.fn(async () => { throw Object.assign(new Error("private timeout detail"), { name: "TimeoutError" }) }),
    })
    await expect(timeoutAdapter.ensureEmptyProject({ name, createRequestedAt: requestedAt }))
      .rejects.toMatchObject({ diagnostic: { stage: "identity", category: "timeout" } })

    const networkAdapter = createVercelProjectAdapter({
      token: "test-token",
      teamId,
      fetcher: vi.fn(async () => { throw new Error("secret-bearing transport detail") }),
    })
    await expect(networkAdapter.ensureEmptyProject({ name, createRequestedAt: requestedAt }))
      .rejects.toMatchObject({ diagnostic: { stage: "identity", category: "network" } })

    const shapeAdapter = createVercelProjectAdapter({
      token: "test-token",
      teamId,
      fetcher: vi.fn(async () => response({ uid: 42 })),
    })
    await expect(shapeAdapter.ensureEmptyProject({ name, createRequestedAt: requestedAt }))
      .rejects.toMatchObject({ diagnostic: { stage: "identity", category: "invalid_response" } })
  })
})
