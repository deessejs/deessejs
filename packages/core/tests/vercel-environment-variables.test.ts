import { describe, expect, it, vi } from "vitest"
import { createVercelEnvironmentVariablesAdapter } from "../src/integrations/vercel/environment-variables.js"

type FakeRequest = string | URL | Request
const teamId = "team_operator"
const rows = [
  { id: "preview-secret", key: "API_TOKEN", value: "never-return-this", type: "sensitive", target: ["preview"], updatedAt: 1 },
  { id: "production-secret", key: "API_TOKEN", value: "different-secret", type: "sensitive", target: ["production"], updatedAt: 2 },
  { id: "shared", key: "SHARED", value: "shared-secret", type: "sensitive", target: ["preview", "production"], updatedAt: 3 },
  { id: "branch", key: "BRANCH_ONLY", value: "branch-secret", type: "sensitive", target: ["preview"], gitBranch: "feature", updatedAt: 4 },
  { id: "generated", key: "DATABASE_URL", value: "linked-secret", type: "sensitive", target: ["production"], configurationId: "cfg-1", contentHint: { type: "postgres-url" }, updatedAt: 5 },
]

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
}

describe("Vercel environment variable adapter", () => {
  it("lists metadata for one target without returning provider values", async () => {
    const fetcher = vi.fn(async () => response({ envs: rows }))
    const adapter = createVercelEnvironmentVariablesAdapter({ token: "dummy", teamId, fetcher })

    const result = await adapter.list("prj_managed", "preview")

    expect(result).toHaveLength(3)
    expect(result.find((row) => row.id === "preview-secret")).toMatchObject({ type: "secret", editable: true })
    expect(result.find((row) => row.id === "shared")).toMatchObject({ editable: false })
    expect(result.find((row) => row.id === "branch")).toMatchObject({ branch: "feature", editable: false })
    expect(JSON.stringify(result)).not.toContain("never-return-this")
    expect(JSON.stringify(result)).not.toContain("shared-secret")
    expect(String(fetcher.mock.calls[0]?.[0])).toContain("teamId=team_operator")
    expect(String(fetcher.mock.calls[0]?.[0])).not.toContain("decrypt")
  })

  it("creates one Secret in one target and sends no other scope", async () => {
    const requests: Array<{ url: string; init?: RequestInit }> = []
    const fetcher = vi.fn(async (url: FakeRequest, init?: RequestInit) => {
      requests.push({ url: String(url), init })
      return String(url).includes("/v10/") ? response({ envs: [] }) : response({ id: "new-id" }, 201)
    })
    const adapter = createVercelEnvironmentVariablesAdapter({ token: "dummy", teamId, fetcher })

    await adapter.create({ projectId: "prj_managed", scope: "preview", key: "NEW_TOKEN", value: "dummy-value", type: "secret" })

    expect(JSON.parse(String(requests[1]?.init?.body))).toMatchObject({ type: "sensitive", visibility: "secret", target: ["preview"] })
  })

  it("replaces only an isolated Preview variable and refuses shared or branch records", async () => {
    let rowsResponse: unknown = { envs: rows }
    const requests: Array<{ url: string; init?: RequestInit }> = []
    const fetcher = vi.fn(async (url: FakeRequest, init?: RequestInit) => {
      requests.push({ url: String(url), init })
      if (String(url).includes("/v10/")) return response(rowsResponse)
      return response({ id: "preview-secret" })
    })
    const adapter = createVercelEnvironmentVariablesAdapter({ token: "dummy", teamId, fetcher })

    await adapter.replace({ projectId: "prj_managed", id: "preview-secret", scope: "preview", value: "new-dummy" })
    expect(JSON.parse(String(requests[1]?.init?.body))).toMatchObject({ target: ["preview"], value: "new-dummy" })
    await expect(adapter.replace({ projectId: "prj_managed", id: "production-secret", scope: "preview", value: "wrong-target" }))
      .rejects.toMatchObject({ diagnostic: { category: "scope_conflict" } })
    await expect(adapter.remove({ projectId: "prj_managed", id: "shared", scope: "preview" }))
      .rejects.toMatchObject({ diagnostic: { category: "scope_conflict" } })
    await expect(adapter.remove({ projectId: "prj_managed", id: "branch", scope: "preview" }))
      .rejects.toMatchObject({ diagnostic: { category: "scope_conflict" } })
    rowsResponse = { envs: rows }
  })

  it("does not return provider error bodies or allow NEXT_PUBLIC secrets", async () => {
    const adapter = createVercelEnvironmentVariablesAdapter({
      token: "dummy",
      teamId,
      fetcher: vi.fn(async () => response({ error: "private detail" }, 403)),
    })
    await expect(adapter.list("prj_managed", "production")).rejects.toMatchObject({
      diagnostic: { category: "http", providerStatus: 403 },
    })
    await expect(adapter.create({ projectId: "prj_managed", scope: "preview", key: "NEXT_PUBLIC_TOKEN", value: "dummy", type: "secret" }))
      .rejects.toMatchObject({ diagnostic: { category: "scope_conflict" } })
  })
})
