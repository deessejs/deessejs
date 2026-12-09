import { createHmac } from "node:crypto"
import { readFileSync } from "node:fs"
import { beforeAll, describe, expect, it } from "vitest"
import { GET, OPTIONS, POST } from "../app/api/[[...route]]/route"
import { serverEnv } from "@workspace/env/server"

const request = (path: string, method = "GET", init: RequestInit = {}) =>
  new Request(`https://app.deessejs.com${path}`, { method, ...init })

type SessionFixture = {
  userId: string
  email: string
  sessionId: string
  token: string
}

const sessionFixturePath = process.env.FIRST_PARTY_PARITY_FIXTURE_FILE
const hasSessionFixture = Boolean(
  process.env.FIRST_PARTY_READY_DATABASE === "true" && sessionFixturePath,
)

const readSessionFixture = (): SessionFixture => {
  if (!sessionFixturePath) throw new Error("First-party session fixture is missing")
  return JSON.parse(readFileSync(sessionFixturePath, "utf8")) as SessionFixture
}

const sessionCookie = (token: string): string => {
  const signature = createHmac(
    "sha256",
    serverEnv.BETTER_AUTH_SECRET ?? "unit-test-secret-which-is-long-enough",
  )
    .update(token)
    .digest("base64")
  return `better-auth.session_token=${encodeURIComponent(`${token}.${signature}`)}`
}

const acceptanceMatrix = [
  ["`GET /api/v1/auth/get-session` with a valid existing cookie", "200 and same user/session shape and cookie semantics as baseline; exactly one Better Auth instance serves it."],
  ["Same endpoint without cookie", "Existing unauthenticated result, no accidental login or session creation."],
  ["Existing sign-in/sign-out or another cookie-mutating auth flow", "Same endpoint, status/body, cookie name/options, and session continuity across requests. Include product-used organization/admin/Stripe/email/provider plugin behavior."],
  ["Existing public oRPC procedure at `/api/v1/rpc/*`", "Same status, V1 payload, headers, request ID, and error mapping."],
  ["Existing protected oRPC procedure with valid session", "Same permitted result, identity/session/requestId context, and persistence effect."],
  ["Protected procedure without session or with wrong organization/role", "Same unauthenticated/forbidden result and no side effect."],
  ["Unknown procedure under `/api/v1/rpc/*`", "Falls through Deesse and product handling to documented product JSON 404; no generic success or swallowed request."],
  ["Unknown path under `/api/v1/*`", "Current product JSON 404 with request ID."],
  ["`OPTIONS` preflight through catch-all for allowed origin", "Reaches shared outer Hono CORS middleware before either host branch; credentials CORS headers and requested headers/method are present. Disallowed origin is not echoed."],
  ["Full dispatch composition: auth, moved RPC, direct route, unknown URL", "Each reaches exactly its assigned handler once; prefix applied exactly once; request ID/security/CORS middleware run once; no duplicate/shadowed paths; unmatched routes reach product JSON 404."],
  ["`GET /schema/project/v1.json` through public alias and API path", "Both resolve to schema with existing cache headers."],
  ["`GET /.well-known/oauth-protected-resource/<resource>`", "Alias reaches product metadata route; issuer/resource/scopes unchanged. Invalid resource path retains existing not-found behavior."],
  ["MCP resource POST without bearer, insufficient scope, and allowed scope", "Denials retain current OAuth error/status; allowed request reaches product MCP handler with identity/scopes and tool authorization intact."],
  ["GitHub App OAuth/install starts and callbacks", "Existing session/state validation and redirects preserved; invalid/missing state/session is denied as before."],
  ["`GET /api/v1/r/registry.json` and representative `/r/*`, blog/changelog feeds", "Current visibility, body, and caching behavior preserved."],
  ["`GET /api/v1/health`, `/ready`, `/version`", "Liveness remains 200; readiness is 200 when DB responds and 503 when unavailable; version rate/cache contract unchanged."],
  ["Image route: allowed, denied, missing object", "Same streamed body/type/cache policy; unauthorized or absent object is not exposed and returns current not-found behavior."],
  ["Cleanup endpoints: no secret, wrong secret, correct secret", "Existing 503 when unconfigured, 401 when invalid, success only for valid bearer secret."],
  ["Build and package outputs", "App build/typecheck succeeds; Deesse and adapter build; every manifest export resolves to generated dist file/declaration; isolated packed consumer builds without workspace links; no package source imports."],
  ["Startup/database/rollback", "Startup and ordinary requests perform no DDL; migration SQL reviewed; disabling Deesse route delegation restores prior product mapping without changing published framework packages or session store."],
] as const

describe("RFC v213 first-party composition acceptance matrix", () => {
  beforeAll(async () => {
    const warmup = await GET(request("/api/v1/health"))
    expect(warmup.status).toBe(200)
  }, 30_000)

  for (const [requestDescription, requiredOutcome] of acceptanceMatrix) {
    it.todo(`${requestDescription}: ${requiredOutcome}`)
  }

  it("routes session reads through the catch-all without creating a session", async () => {
    const response = await GET(request("/api/v1/auth/get-session"))

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toBeNull()
    expect(response.headers.get("set-cookie")).toBeNull()
  })

  it.skipIf(!hasSessionFixture)(
    "returns the same Better Auth session identity for a valid cookie across reads",
    async () => {
      const fixture = readSessionFixture()
      const cookie = sessionCookie(fixture.token)
      const first = await GET(
        request("/api/v1/auth/get-session", "GET", {
          headers: { cookie },
        }),
      )
      const second = await GET(
        request("/api/v1/auth/get-session", "GET", {
          headers: { cookie },
        }),
      )

      expect(first.status).toBe(200)
      expect(second.status).toBe(200)
      const firstSession = await first.json()
      const secondSession = await second.json()
      expect(firstSession).toMatchObject({
        session: { id: fixture.sessionId },
        user: { id: fixture.userId, email: fixture.email },
      })
      expect(secondSession).toMatchObject({
        session: { id: fixture.sessionId },
        user: { id: fixture.userId, email: fixture.email },
      })
    },
  )

  it.skipIf(!hasSessionFixture)(
    "allows a read-only protected RPC for the valid session and denies it without a cookie",
    async () => {
      const fixture = readSessionFixture()
      const body = JSON.stringify({ json: null })
      const allowed = await POST(
        request("/api/v1/rpc/organization/listMineWithPlans", "POST", {
          headers: {
            "content-type": "application/json",
            cookie: sessionCookie(fixture.token),
          },
          body,
        }),
      )
      const denied = await POST(
        request("/api/v1/rpc/organization/listMineWithPlans", "POST", {
          headers: { "content-type": "application/json" },
          body,
        }),
      )

      expect(allowed.status).toBe(200)
      await expect(allowed.json()).resolves.toMatchObject({
        json: { organizations: [] },
      })
      expect(denied.status).toBe(401)
      await expect(denied.json()).resolves.toMatchObject({
        json: { code: "UNAUTHORIZED", status: 401 },
      })
    },
  )

  it("runs health and unknown routes through one outer request ID and security middleware", async () => {
    const health = await GET(request("/api/v1/health", "GET", {
      headers: { "x-request-id": "composition-health-1" },
    }))
    expect(health.status).toBe(200)
    expect(health.headers.get("x-request-id")).toBe("composition-health-1")
    expect(health.headers.get("x-content-type-options")).toBe("nosniff")

    const missing = await GET(request("/api/v1/route-not-found", "GET", {
      headers: { "x-request-id": "composition-missing-1" },
    }))
    expect(missing.status).toBe(404)
    expect(missing.headers.get("x-request-id")).toBe("composition-missing-1")
    await expect(missing.json()).resolves.toMatchObject({
      defined: false,
      code: "NOT_FOUND",
      requestId: "composition-missing-1",
    })
  })

  it("preserves schema aliases and the product API path", async () => {
    const alias = await GET(request("/schema/project/v1.json"))
    const apiPath = await GET(request("/api/v1/schema/project/v1.json"))

    expect(alias.status).toBe(200)
    expect(apiPath.status).toBe(200)
    expect(alias.headers.get("cache-control")).toBe(apiPath.headers.get("cache-control"))
    await expect(alias.json()).resolves.toEqual(await apiPath.json())
  })

  it("keeps a static registry item and feeds on the product handler", async () => {
    const registry = await GET(request("/api/v1/r/button.json"))
    const blogFeed = await GET(request("/api/v1/blog/feed.xml"))
    const changelogFeed = await GET(request("/api/v1/changelog/feed.xml"))

    expect(registry.status).toBe(200)
    expect(registry.headers.get("content-type")).toContain("application/json")
    expect((await registry.json()).name).toBe("button")
    expect(blogFeed.status).toBe(200)
    expect(blogFeed.headers.get("content-type")).toContain("application/rss+xml")
    expect(changelogFeed.status).toBe(200)
    expect(changelogFeed.headers.get("content-type")).toContain("application/rss+xml")
  })

  it("keeps unknown RPCs on the product JSON 404 path", async () => {
    const response = await POST(request("/api/v1/rpc/does-not-exist", "POST", {
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: null, path: ["does-not-exist"] }),
    }))

    expect(response.status).toBe(404)
    expect(response.headers.get("x-request-id")).toBeTruthy()
    await expect(response.json()).resolves.toMatchObject({
      defined: false,
      code: "NOT_FOUND",
    })
  })

  it("keeps protected product procedures denied without a session", async () => {
    const response = await POST(request("/api/v1/rpc/organization/bySlug", "POST", {
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: { slug: "read-only-missing-fixture" } }),
    }))

    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toMatchObject({
      json: { code: "UNAUTHORIZED", status: 401 },
    })
  })

  it("preserves public MCP metadata and unauthenticated resource denial", async () => {
    const resourcePath = new URL(serverEnv.MCP_RESOURCE_URL).pathname
    const metadata = await GET(request(`/.well-known/oauth-protected-resource${resourcePath}`))
    const denied = await POST(request(resourcePath, "POST", {
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    }))

    expect(metadata.status).toBe(200)
    await expect(metadata.json()).resolves.toMatchObject({
      resource: serverEnv.MCP_RESOURCE_URL,
      scopes_supported: ["templates:read", "organizations:read"],
    })
    expect(denied.status).toBe(401)
    expect(denied.headers.get("www-authenticate")).toContain("resource_metadata=")
  })

  it("keeps the existing allowed-origin preflight contract through OPTIONS", async () => {
    const response = await OPTIONS(request("/api/v1/rpc/templates/list", "OPTIONS", {
      headers: {
        Origin: "https://deessejs.com",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
      },
    }))

    expect(response.status).toBe(204)
    expect(response.headers.get("access-control-allow-origin")).toBe("https://deessejs.com")
    expect(response.headers.get("access-control-allow-credentials")).toBe("true")
    expect(response.headers.get("access-control-allow-methods")).toContain("POST")
    expect(response.headers.get("access-control-allow-headers")).toContain("content-type")
  })

  it("does not reflect a disallowed origin in preflight", async () => {
    const response = await OPTIONS(request("/api/v1/rpc/templates/list", "OPTIONS", {
      headers: {
        Origin: "https://untrusted.invalid",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
      },
    }))

    expect(response.status).toBe(204)
    expect(response.headers.get("access-control-allow-origin")).toBeNull()
  })

  it("preserves unavailable readiness and missing GitHub callback behavior", async () => {
    const readiness = await GET(request("/api/v1/ready"))
    const callback = await GET(request("/api/v1/github-app/oauth/callback"))

    expect(readiness.status).toBe(process.env.FIRST_PARTY_READY_DATABASE === "true" ? 200 : 503)
    expect(callback.status).toBe(302)
    expect(callback.headers.get("location")).toContain("githubApp=error")
    expect(callback.headers.get("set-cookie")).toContain("Max-Age=0")
  })

  it.skipIf(process.env.FIRST_PARTY_READY_DATABASE !== "true")("preserves ready status when the database responds", async () => {
    const response = await GET(request("/api/v1/ready"))

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ status: "ready" })
  })

  it("keeps missing image objects private and not found", async () => {
    const response = await GET(request("/api/v1/images/not-a-uuid"))

    expect(response.status).toBe(404)
    expect(response.headers.get("cache-control")).toBeNull()
  })
})
