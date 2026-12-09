import { afterEach, describe, expect, it, vi } from "vitest"
import { auth } from "@workspace/auth"
import { api } from "../../../api-host/src/index.ts"

describe("first-party API host composition", () => {
  afterEach(() => vi.restoreAllMocks())

  it("delegates one protected RPC and resolves its product session once", async () => {
    const getSession = vi.spyOn(auth.api, "getSession").mockResolvedValue(null)
    const response = await api.request("/api/v1/rpc/organization/bySlug", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: { slug: "read-only-missing-fixture" } }),
    })

    expect(response.status).toBe(401)
    expect(getSession).toHaveBeenCalledTimes(1)
  })
})
