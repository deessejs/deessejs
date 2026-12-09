import { describe, expect, it } from "vitest"
import { Hono } from "hono"
import { cleanupAuthorizationFailure } from "../../src/http/routes/cleanup-authorization.js"

const SECRET = "local-test-cleanup-secret-with-more-than-32-characters"

function createRoute(secret: string | undefined) {
  const app = new Hono()
  app.get("/cleanup", (context) => {
    const failure = cleanupAuthorizationFailure(
      context,
      context.req.header("authorization"),
      secret,
    )
    if (failure) return failure
    return context.json({ cleaned: true })
  })
  return app
}

describe("cleanup endpoint authorization responses", () => {
  it("returns 503 when cleanup has no configured secret", async () => {
    const response = await createRoute(undefined).request("/cleanup")

    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toEqual({
      error: "Cleanup is not configured.",
    })
  })

  it("returns 401 for a wrong bearer secret", async () => {
    const response = await createRoute(SECRET).request("/cleanup", {
      headers: { authorization: "Bearer incorrect-local-secret" },
    })

    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized." })
  })

  it("continues to cleanup only for the configured bearer secret", async () => {
    const response = await createRoute(SECRET).request("/cleanup", {
      headers: { authorization: `Bearer ${SECRET}` },
    })

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ cleaned: true })
  })
})
