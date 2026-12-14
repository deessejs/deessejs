import { describe, expect, it } from "vitest"
import { inject } from "vitest"
import { serverEnv } from "@workspace/env/server"
import { apiHost } from "../../src/host.js"

const POSTGRES_READY = inject("postgres:ready") === true

describe.skipIf(!POSTGRES_READY)("managed-release cleanup endpoint authorization", () => {
  it("rejects a wrong bearer and runs cleanup only for the configured secret", async () => {
    expect(serverEnv.CRON_SECRET).toBeTypeOf("string")
    const wrong = await apiHost.request("/api/v1/internal/managed-releases/cleanup", {
      headers: { authorization: "Bearer incorrect-local-cleanup-secret" },
    })
    expect(wrong.status).toBe(401)
    await expect(wrong.json()).resolves.toEqual({ error: "Unauthorized." })

    const allowed = await apiHost.request("/api/v1/internal/managed-releases/cleanup", {
      headers: { authorization: `Bearer ${serverEnv.CRON_SECRET}` },
    })
    expect(allowed.status).toBe(200)
    expect(await allowed.json()).toBeTypeOf("object")
  })
})
