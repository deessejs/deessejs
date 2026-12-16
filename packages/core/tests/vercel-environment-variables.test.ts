import { describe, expect, it, vi } from "vitest"
import { createVercelEnvironmentVariablesAdapter } from "../src/integrations/vercel/environment-variables.js"

type FakeRequest = string | URL | Request
const teamId = "team_operator"
const rows = [
  {
    id: "preview-secret",
    key: "API_TOKEN",
    value: "never-return-this",
    type: "sensitive",
    target: ["preview"],
    updatedAt: 1,
  },
  {
    id: "production-secret",
    key: "API_TOKEN",
    value: "different-secret",
    type: "sensitive",
    target: ["production"],
    updatedAt: 2,
  },
  {
    id: "shared",
    key: "SHARED",
    value: "shared-secret",
    type: "sensitive",
    target: ["preview", "production"],
    updatedAt: 3,
  },
  {
    id: "branch",
    key: "BRANCH_ONLY",
    value: "branch-secret",
    type: "sensitive",
    target: ["preview"],
    gitBranch: "feature",
    updatedAt: 4,
  },
  {
    id: "generated",
    key: "DATABASE_URL",
    value: "linked-secret",
    type: "sensitive",
    target: ["production"],
    configurationId: "cfg-1",
    contentHint: { type: "postgres-url" },
    updatedAt: 5,
  },
  {
    id: "edge-config",
    key: "EDGE_CONFIG",
    value: "edge-secret",
    type: "encrypted",
    target: ["production"],
    edgeConfigId: "edge-1",
    updatedAt: 6,
  },
]

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

describe("Vercel environment variable adapter", () => {
  it("lists metadata for one target without returning provider values", async () => {
    const fetcher = vi.fn(async () => response({ envs: rows }))
    const adapter = createVercelEnvironmentVariablesAdapter({
      token: "dummy",
      teamId,
      fetcher,
    })

    const result = await adapter.list("prj_managed", "preview")

    expect(result).toHaveLength(3)
    expect(result.find((row) => row.id === "preview-secret")).toMatchObject({
      type: "secret",
      editable: true,
    })
    expect(result.find((row) => row.id === "shared")).toMatchObject({
      editable: false,
    })
    expect(result.find((row) => row.id === "branch")).toMatchObject({
      branch: "feature",
      editable: false,
    })
    expect(JSON.stringify(result)).not.toContain("never-return-this")
    expect(JSON.stringify(result)).not.toContain("shared-secret")
    expect(String(fetcher.mock.calls[0]?.[0])).toContain("teamId=team_operator")
    expect(String(fetcher.mock.calls[0]?.[0])).not.toContain("decrypt")
  })

  it("creates one Secret in one target and sends no other scope", async () => {
    const requests: Array<{ url: string; init?: RequestInit }> = []
    const fetcher = vi.fn(async (url: FakeRequest, init?: RequestInit) => {
      requests.push({ url: String(url), init })
      return String(url).includes("/v10/")
        ? response([])
        : response({ id: "new-id" }, 201)
    })
    const adapter = createVercelEnvironmentVariablesAdapter({
      token: "dummy",
      teamId,
      fetcher,
    })

    await adapter.create({
      projectId: "prj_managed",
      scope: "preview",
      key: "NEW_TOKEN",
      value: "dummy-value",
      type: "secret",
    })

    expect(JSON.parse(String(requests[1]?.init?.body))).toMatchObject({
      type: "sensitive",
      target: ["preview"],
    })
    expect(JSON.parse(String(requests[1]?.init?.body))).not.toHaveProperty(
      "visibility"
    )
  })

  it("replaces only an isolated Preview variable and refuses shared or branch records", async () => {
    const requests: Array<{ url: string; init?: RequestInit }> = []
    const fetcher = vi.fn(async (url: FakeRequest, init?: RequestInit) => {
      requests.push({ url: String(url), init })
      if (String(url).includes("/v10/")) return response(rows)
      return response({ id: "preview-secret" })
    })
    const adapter = createVercelEnvironmentVariablesAdapter({
      token: "dummy",
      teamId,
      fetcher,
    })

    await adapter.replace({
      projectId: "prj_managed",
      id: "preview-secret",
      scope: "preview",
      value: "new-dummy",
    })
    expect(JSON.parse(String(requests[1]?.init?.body))).toMatchObject({
      target: ["preview"],
      value: "new-dummy",
    })
    await adapter.replace({
      projectId: "prj_managed",
      id: "production-secret",
      scope: "production",
      value: "production-dummy",
    })
    expect(JSON.parse(String(requests[3]?.init?.body))).toMatchObject({
      target: ["production"],
      value: "production-dummy",
    })
    await adapter.remove({
      projectId: "prj_managed",
      id: "production-secret",
      scope: "production",
    })
    expect(requests[5]?.url).toContain("/production-secret?")
    expect(requests[5]?.init?.method).toBe("DELETE")
    await expect(
      adapter.replace({
        projectId: "prj_managed",
        id: "production-secret",
        scope: "preview",
        value: "wrong-target",
      })
    ).rejects.toMatchObject({ diagnostic: { category: "scope_conflict" } })
    await expect(
      adapter.remove({
        projectId: "prj_managed",
        id: "shared",
        scope: "preview",
      })
    ).rejects.toMatchObject({ diagnostic: { category: "scope_conflict" } })
    await expect(
      adapter.remove({
        projectId: "prj_managed",
        id: "branch",
        scope: "preview",
      })
    ).rejects.toMatchObject({ diagnostic: { category: "scope_conflict" } })
    await expect(
      adapter.remove({
        projectId: "prj_managed",
        id: "generated",
        scope: "production",
      })
    ).rejects.toMatchObject({ diagnostic: { category: "scope_conflict" } })
    await expect(
      adapter.remove({
        projectId: "prj_managed",
        id: "edge-config",
        scope: "production",
      })
    ).rejects.toMatchObject({ diagnostic: { category: "scope_conflict" } })
  })

  it("does not return provider error bodies or allow NEXT_PUBLIC secrets", async () => {
    const failingAdapter = createVercelEnvironmentVariablesAdapter({
      token: "dummy",
      teamId,
      fetcher: vi.fn(async () =>
        response({ error: "private detail", value: "dummy-secret" }, 403)
      ),
    })
    const failure = await failingAdapter
      .list("prj_managed", "production")
      .catch((error: unknown) => error)
    expect(failure).toMatchObject({
      diagnostic: { category: "http", providerStatus: 403 },
    })
    expect(JSON.stringify(failure)).not.toContain("private detail")
    expect(JSON.stringify(failure)).not.toContain("dummy-secret")
    const adapter = createVercelEnvironmentVariablesAdapter({
      token: "dummy",
      teamId,
      fetcher: vi.fn(async () => response([])),
    })
    await expect(
      adapter.create({
        projectId: "prj_managed",
        scope: "preview",
        key: "NEXT_PUBLIC_TOKEN",
        value: "dummy",
        type: "secret",
      })
    ).rejects.toMatchObject({ diagnostic: { category: "invalid_input" } })
  })

  it("allows a key in the other target and blocks a duplicate in the selected target", async () => {
    let createBody: unknown
    const fetcher = vi.fn(async (url: FakeRequest, init?: RequestInit) => {
      if (String(url).includes("/v10/")) return response([rows[1]])
      createBody = JSON.parse(String(init?.body))
      return response({ id: "preview-new" }, 201)
    })
    const adapter = createVercelEnvironmentVariablesAdapter({
      token: "dummy",
      teamId,
      fetcher,
    })

    await adapter.create({
      projectId: "prj_managed",
      scope: "preview",
      key: "API_TOKEN",
      value: "dummy-preview",
      type: "secret",
    })
    expect(createBody).toMatchObject({
      target: ["preview"],
    })
    const duplicateFetcher = vi.fn(async () => response([rows[0]]))
    const duplicateAdapter = createVercelEnvironmentVariablesAdapter({
      token: "dummy",
      teamId,
      fetcher: duplicateFetcher,
    })
    await expect(
      duplicateAdapter.create({
        projectId: "prj_managed",
        scope: "preview",
        key: "API_TOKEN",
        value: "dummy",
        type: "secret",
      })
    ).rejects.toMatchObject({ diagnostic: { category: "scope_conflict" } })
    expect(duplicateFetcher).toHaveBeenCalledTimes(1)
  })

  it("recovers after a transient list failure without retaining provider details", async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error("secret-bearing timeout details"))
      .mockResolvedValueOnce(response([rows[0]]))
    const adapter = createVercelEnvironmentVariablesAdapter({
      token: "dummy",
      teamId,
      fetcher,
    })
    const error = await adapter
      .list("prj_managed", "preview")
      .catch((caught: unknown) => caught)

    expect(JSON.stringify(error)).not.toContain(
      "secret-bearing timeout details"
    )
    await expect(adapter.list("prj_managed", "preview")).resolves.toHaveLength(
      1
    )
    expect(fetcher).toHaveBeenCalledTimes(2)
  })
})
