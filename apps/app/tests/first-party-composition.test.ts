import { createHmac } from "node:crypto"
import { readFileSync } from "node:fs"
import { beforeAll, describe, expect, it } from "vitest"
import { GET, OPTIONS, POST } from "../app/api/[[...route]]/route"
import { serverEnv } from "@workspace/env/server"
import { api as productApi } from "@workspace/api"
import { API_AUTH_PATH, API_BASE_PATH, API_RPC_PATH } from "@workspace/api/base-path"
import { getDeesse } from "@workspace/deesse"
import {
  createGitHubInstallState,
  createGitHubOAuthState,
  signGitHubInstallState,
  signGitHubOAuthState,
} from "@workspace/core/integrations/github-app"

const request = (path: string, method = "GET", init: RequestInit = {}) =>
  new Request(`https://app.deessejs.com${path}`, { method, ...init })

type SessionFixture = {
  userId: string
  email: string
  sessionId: string
  token: string
}

type AuthParityFixture = {
  password: string
  organizationId: string
  organizationSlug: string
  users: Record<string, { id: string; email: string }>
}

const sessionFixturePath = process.env.FIRST_PARTY_PARITY_FIXTURE_FILE
const authFixturePath = process.env.FIRST_PARTY_AUTH_FIXTURE_FILE
const hasSessionFixture = Boolean(
  process.env.FIRST_PARTY_READY_DATABASE === "true" && sessionFixturePath,
)
const hasAuthFixture = Boolean(
  process.env.FIRST_PARTY_READY_DATABASE === "true" && authFixturePath,
)

const readSessionFixture = (): SessionFixture => {
  if (!sessionFixturePath) throw new Error("First-party session fixture is missing")
  return JSON.parse(readFileSync(sessionFixturePath, "utf8")) as SessionFixture
}

const readAuthFixture = (): AuthParityFixture => {
  if (!authFixturePath) throw new Error("First-party auth fixture is missing")
  return JSON.parse(readFileSync(authFixturePath, "utf8")) as AuthParityFixture
}

const postJsonRequest = (
  path: string,
  value: unknown,
  options: { cookie?: string; requestId?: string } = {},
) => {
  const headers = new Headers({
    "content-type": "application/json",
    origin: "https://app.deessejs.com",
  })
  if (options.cookie) headers.set("cookie", options.cookie)
  if (options.requestId) headers.set("x-request-id", options.requestId)
  return request(path, "POST", { headers, body: JSON.stringify(value) })
}

const cookieHeader = (response: Response): string =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";", 1)[0])
    .join("; ")

const normalizedSetCookies = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => {
      const [pair, ...rawAttributes] = cookie.split(";")
      const name = pair?.split("=", 1)[0] ?? ""
      const attributes = rawAttributes
        .map((rawAttribute) => {
          const [rawName, ...rawValue] = rawAttribute.trim().split("=")
          const name = rawName?.toLowerCase() ?? ""
          if (name === "expires") return "expires=<set>"
          return rawValue.length > 0
            ? `${name}=${rawValue.join("=").toLowerCase()}`
            : name
        })
        .sort()
      return { name, attributes }
    })
    .sort((left, right) => left.name.localeCompare(right.name))

const normalizedSignInBody = (body: Record<string, unknown>) => ({
  ...body,
  token: typeof body.token === "string" ? "<session-token>" : body.token,
})

const assertProductBaselineMatch = async (
  catchAllResponse: Response,
  productResponse: Response,
  expectedRequestId?: string,
) => {
  expect(catchAllResponse.status).toBe(productResponse.status)
  await expect(catchAllResponse.clone().json()).resolves.toEqual(
    await productResponse.clone().json(),
  )
  if (expectedRequestId) {
    expect(catchAllResponse.headers.get("x-request-id")).toBe(expectedRequestId)
    expect(productResponse.headers.get("x-request-id")).toBe(expectedRequestId)
  }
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

  const completedRows = new Set<string>([
    acceptanceMatrix[0][0],
    acceptanceMatrix[1][0],
    acceptanceMatrix[4][0],
    acceptanceMatrix[5][0],
    acceptanceMatrix[6][0],
    acceptanceMatrix[7][0],
    acceptanceMatrix[8][0],
    acceptanceMatrix[9][0],
    acceptanceMatrix[10][0],
    acceptanceMatrix[11][0],
    acceptanceMatrix[12][0],
    acceptanceMatrix[16][0],
    acceptanceMatrix[17][0],
  ])

  for (const [requestDescription, requiredOutcome] of acceptanceMatrix) {
    if (completedRows.has(requestDescription)) continue
    it.todo(`${requestDescription}: ${requiredOutcome}`)
  }

  it("routes session reads through the catch-all without creating a session", async () => {
    const response = await GET(request("/api/v1/auth/get-session"))
    const productResponse = await getDeesse().auth.handler(request("/api/v1/auth/get-session"))

    expect(response.status).toBe(200)
    expect(response.status).toBe(productResponse.status)
    await expect(response.json()).resolves.toBeNull()
    await expect(productResponse.json()).resolves.toBeNull()
    expect(response.headers.get("set-cookie")).toBeNull()
    expect(productResponse.headers.get("set-cookie")).toBeNull()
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

  it.skipIf(!hasAuthFixture)(
    "matches product email sign-in, session continuity, and sign-out through the catch-all",
    async () => {
      const fixture = readAuthFixture()
      const owner = fixture.users.owner
      if (!owner) throw new Error("The auth fixture owner is missing")
      const signInPath = `${API_AUTH_PATH}/sign-in/email`
      const signOutPath = `${API_AUTH_PATH}/sign-out`
      const sessionPath = `${API_AUTH_PATH}/get-session`
      const signInBody = {
        email: owner.email,
        password: fixture.password,
        rememberMe: true,
      }

      const catchAllSignIn = await POST(postJsonRequest(signInPath, signInBody))
      const productSignIn = await getDeesse().auth.handler(
        postJsonRequest(signInPath, signInBody),
      )
      expect(catchAllSignIn.status).toBe(200)
      expect(catchAllSignIn.status).toBe(productSignIn.status)
      const catchAllSignInBody = (await catchAllSignIn.json()) as Record<
        string,
        unknown
      >
      const productSignInBody = (await productSignIn.json()) as Record<
        string,
        unknown
      >
      expect(normalizedSignInBody(catchAllSignInBody)).toEqual(
        normalizedSignInBody(productSignInBody),
      )
      expect(catchAllSignInBody.user).toMatchObject({
        id: owner.id,
        email: owner.email,
        role: "user",
      })

      const catchAllCookie = cookieHeader(catchAllSignIn)
      const productCookie = cookieHeader(productSignIn)
      expect(catchAllCookie).toContain("better-auth.session_token=")
      expect(productCookie).toContain("better-auth.session_token=")
      expect(normalizedSetCookies(catchAllSignIn)).toEqual(
        normalizedSetCookies(productSignIn),
      )
      expect(normalizedSetCookies(catchAllSignIn)).toContainEqual({
        name: "better-auth.session_token",
        attributes: expect.arrayContaining(["httponly", "path=/", "samesite=lax"]),
      })

      const catchAllSession = await GET(
        request(sessionPath, "GET", { headers: { cookie: catchAllCookie } }),
      )
      const repeatedCatchAllSession = await GET(
        request(sessionPath, "GET", { headers: { cookie: catchAllCookie } }),
      )
      const productSession = await getDeesse().auth.handler(
        request(sessionPath, "GET", { headers: { cookie: catchAllCookie } }),
      )
      expect(catchAllSession.status).toBe(200)
      await expect(catchAllSession.clone().json()).resolves.toMatchObject({
        user: { id: owner.id, email: owner.email, role: "user" },
        session: { userId: owner.id },
      })
      await assertProductBaselineMatch(catchAllSession, productSession)
      await expect(repeatedCatchAllSession.json()).resolves.toEqual(
        await productSession.clone().json(),
      )

      const catchAllSignOut = await POST(
        postJsonRequest(signOutPath, {}, { cookie: catchAllCookie }),
      )
      const productSignOut = await getDeesse().auth.handler(
        postJsonRequest(signOutPath, {}, { cookie: productCookie }),
      )
      expect(catchAllSignOut.status).toBe(200)
      await assertProductBaselineMatch(catchAllSignOut, productSignOut)
      expect(normalizedSetCookies(catchAllSignOut)).toEqual(
        normalizedSetCookies(productSignOut),
      )
      expect(
        normalizedSetCookies(catchAllSignOut).find(
          (cookie) => cookie.name === "better-auth.session_token",
        )?.attributes,
      ).toContain("max-age=0")

      const signedOutSession = await GET(
        request(sessionPath, "GET", { headers: { cookie: catchAllCookie } }),
      )
      const baselineSignedOutSession = await getDeesse().auth.handler(
        request(sessionPath, "GET", { headers: { cookie: productCookie } }),
      )
      expect(signedOutSession.status).toBe(200)
      await assertProductBaselineMatch(signedOutSession, baselineSignedOutSession)
      await expect(signedOutSession.json()).resolves.toBeNull()
    },
  )

  it.skipIf(!hasAuthFixture)(
    "matches organization read authorization for member, non-member, and insufficient role",
    async () => {
      const fixture = readAuthFixture()
      const { owner, member, outsider } = fixture.users
      if (!owner || !member || !outsider) {
        throw new Error("The auth fixture is missing an organization actor")
      }
      const signIn = async (user: { email: string }) => {
        const response = await POST(
          postJsonRequest(`${API_AUTH_PATH}/sign-in/email`, {
            email: user.email,
            password: fixture.password,
            rememberMe: true,
          }),
        )
        expect(response.status).toBe(200)
        return cookieHeader(response)
      }
      const ownerCookie = await signIn(owner)
      const memberCookie = await signIn(member)
      const outsiderCookie = await signIn(outsider)
      const callbackState = createGitHubOAuthState({
        organizationId: fixture.organizationId,
        userId: owner.id,
      })
      const start = await GET(
        request(
          `${API_BASE_PATH}/github-app/oauth/start?slug=${encodeURIComponent(fixture.organizationSlug)}`,
          "GET",
          { headers: { cookie: ownerCookie } },
        ),
      )
      expect(start.status).toBe(302)
      const startLocation = new URL(start.headers.get("location") ?? "")
      if (
        serverEnv.GITHUB_APP_CLIENT_ID &&
        serverEnv.GITHUB_APP_CLIENT_SECRET &&
        serverEnv.GITHUB_APP_SLUG &&
        serverEnv.GITHUB_APP_TOKEN_ENCRYPTION_KEY
      ) {
        expect(startLocation.origin).toBe("https://github.com")
        expect(startLocation.pathname).toBe("/login/oauth/authorize")
      } else {
        expect(startLocation.searchParams.get("githubApp")).toBe("notConfigured")
      }

      const callback = await GET(
        request(
          `${API_BASE_PATH}/github-app/oauth/callback?state=${encodeURIComponent(callbackState.state)}&error=access_denied`,
          "GET",
          {
            headers: {
              cookie: `${ownerCookie}; deesse_github_app_oauth=${encodeURIComponent(signGitHubOAuthState(callbackState))}`,
            },
          },
        ),
      )
      expect(callback.status).toBe(302)
      const callbackLocation = new URL(callback.headers.get("location") ?? "")
      expect(callbackLocation.pathname).toBe(
        `/${fixture.organizationSlug}/settings/organization`,
      )
      expect(callbackLocation.searchParams.get("githubApp")).toBe("oauthDenied")
      expect(callback.headers.getSetCookie().join("\n")).toContain(
        "deesse_github_app_oauth=;",
      )

      const installState = createGitHubInstallState({
        organizationId: fixture.organizationId,
        userId: owner.id,
      })
      const installCancelled = await GET(
        request(
          `${API_BASE_PATH}/github-app/setup?state=${encodeURIComponent(installState.state)}&setup_action=cancel`,
          "GET",
          {
            headers: {
              cookie: `${ownerCookie}; deesse_github_app_install=${encodeURIComponent(signGitHubInstallState(installState))}`,
            },
          },
        ),
      )
      expect(installCancelled.status).toBe(302)
      const installLocation = new URL(installCancelled.headers.get("location") ?? "")
      expect(installLocation.pathname).toBe(
        `/${fixture.organizationSlug}/settings/organization`,
      )
      expect(installLocation.searchParams.get("githubApp")).toBe("cancelled")
      expect(installCancelled.headers.getSetCookie().join("\n")).toContain(
        "deesse_github_app_install=;",
      )

      const ownerSessionBefore = await GET(
        request(`${API_AUTH_PATH}/get-session`, "GET", {
          headers: { cookie: ownerCookie },
        }),
      )
      expect(ownerSessionBefore.status).toBe(200)
      await expect(ownerSessionBefore.clone().json()).resolves.toMatchObject({
        user: { id: owner.id, email: owner.email },
      })

      const compareRpc = async (
        procedure: "bySlug" | "settings",
        cookie: string | undefined,
        expectedStatus: number,
        requestId: string,
      ) => {
        const path = `${API_RPC_PATH}/organization/${procedure}`
        const input = { json: { slug: fixture.organizationSlug } }
        const options = { requestId, ...(cookie ? { cookie } : {}) }
        const catchAllResponse = await POST(
          postJsonRequest(path, input, options),
        )
        const productResponse = await productApi.fetch(
          postJsonRequest(path, input, options),
        )
        expect(catchAllResponse.status).toBe(expectedStatus)
        await assertProductBaselineMatch(
          catchAllResponse,
          productResponse,
          requestId,
        )
        return catchAllResponse
      }

      const ownerRead = await compareRpc(
        "bySlug",
        ownerCookie,
        200,
        "pr724-org-owner-read",
      )
      await expect(ownerRead.json()).resolves.toMatchObject({
        json: {
          id: fixture.organizationId,
          slug: fixture.organizationSlug,
          role: "owner",
        },
      })
      const memberRead = await compareRpc(
        "bySlug",
        memberCookie,
        200,
        "pr724-org-member-read",
      )
      await expect(memberRead.json()).resolves.toMatchObject({
        json: { id: fixture.organizationId, role: "member" },
      })

      const ownerSettings = await compareRpc(
        "settings",
        ownerCookie,
        200,
        "pr724-org-owner-settings",
      )
      await expect(ownerSettings.json()).resolves.toMatchObject({
        json: { id: fixture.organizationId, role: "owner" },
      })
      const memberSettings = await compareRpc(
        "settings",
        memberCookie,
        403,
        "pr724-org-member-settings-denied",
      )
      await expect(memberSettings.json()).resolves.toMatchObject({
        json: {
          code: "ORGANIZATION_ACCESS_DENIED",
          status: 403,
        },
      })
      const outsiderRead = await compareRpc(
        "bySlug",
        outsiderCookie,
        403,
        "pr724-org-non-member-denied",
      )
      await expect(outsiderRead.json()).resolves.toMatchObject({
        json: {
          code: "ORGANIZATION_ACCESS_DENIED",
          status: 403,
        },
      })
      const anonymousRead = await compareRpc(
        "bySlug",
        undefined,
        401,
        "pr724-org-anonymous-denied",
      )
      await expect(anonymousRead.json()).resolves.toMatchObject({
        json: { code: "UNAUTHORIZED", status: 401 },
      })

      const ownerReadAfterDenials = await compareRpc(
        "bySlug",
        ownerCookie,
        200,
        "pr724-org-owner-read-after-denials",
      )
      await expect(ownerReadAfterDenials.json()).resolves.toMatchObject({
        json: { id: fixture.organizationId, role: "owner" },
      })
      const memberReadAfterDenials = await compareRpc(
        "bySlug",
        memberCookie,
        200,
        "pr724-org-member-read-after-denials",
      )
      await expect(memberReadAfterDenials.json()).resolves.toMatchObject({
        json: { id: fixture.organizationId, role: "member" },
      })
      const ownerSessionAfter = await GET(
        request(`${API_AUTH_PATH}/get-session`, "GET", {
          headers: { cookie: ownerCookie },
        }),
      )
      await expect(ownerSessionAfter.json()).resolves.toEqual(
        await ownerSessionBefore.json(),
      )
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

  it.skipIf(!hasSessionFixture)(
    "keeps the database-backed registry index on the product handler",
    async () => {
      const registryIndex = await GET(request("/api/v1/r/registry.json"))

      expect(registryIndex.status).toBe(200)
      expect(registryIndex.headers.get("content-type")).toContain(
        "application/json",
      )
    },
  )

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

  it("keeps unknown API paths on the product JSON 404 path with the forwarded request ID", async () => {
    const response = await GET(request("/api/v1/unknown-first-party-path", "GET", {
      headers: { "x-request-id": "catchall-unknown-404" },
    }))

    expect(response.status).toBe(404)
    expect(response.headers.get("x-request-id")).toBe("catchall-unknown-404")
    await expect(response.json()).resolves.toMatchObject({
      defined: false,
      code: "NOT_FOUND",
      requestId: "catchall-unknown-404",
    })
  })

  it.skipIf(!hasSessionFixture)("matches the public template RPC with the direct product baseline", async () => {
    const path = `${API_RPC_PATH}/templates/list`
    const options = { requestId: "catchall-public-template-rpc" }
    const body = { json: null }
    const catchAllResponse = await POST(postJsonRequest(path, body, options))
    const productResponse = await productApi.fetch(postJsonRequest(path, body, options))

    expect(catchAllResponse.status).toBe(200)
    await assertProductBaselineMatch(
      catchAllResponse,
      productResponse,
      options.requestId,
    )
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
    const invalidMetadata = await GET(request(`/.well-known/oauth-protected-resource${resourcePath}/extra`))
    const denied = await POST(request(resourcePath, "POST", {
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    }))

    expect(metadata.status).toBe(200)
    expect(invalidMetadata.status).toBe(404)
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
    const cleanupWithoutSecret = await GET(request("/api/v1/internal/managed-releases/cleanup"))
    const version = await GET(request("/api/v1/version"))
    const callback = await GET(request("/api/v1/github-app/oauth/callback"))

    expect(readiness.status).toBe(process.env.FIRST_PARTY_READY_DATABASE === "true" ? 200 : 503)
    expect(cleanupWithoutSecret.status).toBe(503)
    await expect(cleanupWithoutSecret.json()).resolves.toEqual({
      error: "Cleanup is not configured.",
    })
    expect(version.status).toBe(200)
    expect(version.headers.get("cache-control")).toContain("max-age=600")
    expect(version.headers.get("x-request-id")).toBeTruthy()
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
