import { memoryAdapter } from "@better-auth/memory-adapter"
import { createORPCClient } from "@orpc/client"
import { RPCLink } from "@orpc/client/fetch"
import { os, type RouterClient } from "@orpc/server"
import { username } from "better-auth/plugins"
import { Hono } from "hono"
import { z } from "zod"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createDeesse, plugin } from "../src/index.js"
import { admin as deesseAdmin } from "../src/plugins/admin/index.js"
import { createClient, deesseServer } from "../src/react.js"
import type { AnyPlugin, DatabaseAdapter, DeesseDatabaseCapabilities, DeesseDatabaseService, DeesseRequestContext } from "../src/types.js"
import { toNextJsHandler } from "../src/next.js"

type RequestContext = DeesseRequestContext<never, DeesseDatabaseCapabilities, { id: string }>
const base = os.$context<RequestContext>()

describe("Deesse runtime composition", () => {
  beforeEach(() => vi.stubEnv("API_BASE_URL", ""))

  it("composes a plain object configuration once across simultaneous first access", async () => {
    const handler = vi.fn(() => ({}))
    const feature = plugin({ id: "first-use", handler })
    const initializeSchema = vi.fn()
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
      initializeSchema,
    } satisfies DatabaseAdapter
    const app = createDeesse({
      database,
      auth: {
        baseURL: "http://localhost",
        secret: "deesse-lazy-runtime-test-secret-long-enough",
      },
      plugins: [feature()],
    })

    expect(handler).not.toHaveBeenCalled()
    expect(initializeSchema).not.toHaveBeenCalled()
    const firstAccesses = await Promise.all([
      Promise.resolve().then(() => app.paths.auth),
      Promise.resolve().then(() => app.issuer),
      Promise.resolve().then(() => app.plugins.get("first-use")),
    ])

    expect(firstAccesses[0]).toBe("/api/auth")
    expect(firstAccesses[1]).toBeUndefined()
    expect(firstAccesses[2]).toBeDefined()
    expect(handler).toHaveBeenCalledTimes(1)
    expect(initializeSchema).toHaveBeenCalledTimes(1)
  })

  it("retains each processed plugin output by id after one parsed handler call", () => {
    const handler = vi.fn(({ amount }: { amount: number }) => ({ amount, label: amount.toFixed(2) }))
    const configured = plugin({
      id: "configured-output",
      args: z.object({ amount: z.string().transform(Number) }),
      handler,
    })
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter
    const runtime = createDeesse({
      database,
      auth: { baseURL: "http://localhost", secret: "deesse-output-test-secret-long-enough" },
      plugins: [configured({ amount: "12" })],
    })
    const output = runtime.plugins.get("configured-output")

    expect(output).toEqual({ amount: 12, label: "12.00" })
    expect(Object.isFrozen(output)).toBe(true)
    expect(runtime.plugins.get("unknown-plugin")).toBeUndefined()
    expect(runtime.plugins.entries()).toEqual([["configured-output", output]])
    expect(Object.isFrozen(runtime.plugins.entries())).toBe(true)
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler).toHaveBeenCalledWith({ amount: 12 })
  })

  it("runs plugin handlers once and serves public and authenticated oRPC calls through Hono", async () => {
    const identity = base.handler(({ context }) => {
      const transactions: true = context.database.capabilities.transactions
      const method: string | undefined = context.request?.method
      void [transactions, method]
      return { userId: context.user?.id ?? null, requestMethod: method ?? null }
    })
    const identityRouter = { identity }
    const handler = vi.fn(() => ({ api: { router: identityRouter } }))
    const feature = plugin({ id: "feature", handler })
    const authOptions = {
      baseURL: "http://localhost",
      secret: "deesse-runtime-test-secret-which-is-long-enough",
      emailAndPassword: { enabled: true },
    }
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter
    const app = createDeesse({
      database,
      auth: authOptions,
      plugins: [feature()],
    })

    void app.paths
    expect(handler).toHaveBeenCalledTimes(1)
    const hostClient = createORPCClient(new RPCLink({ url: "http://localhost/api/rpc", fetch: (request, init) => app.handler(new Request(request, init)) })) as RouterClient<{ feature: typeof identityRouter }>
    const httpAnonymous = await hostClient.feature.identity()
    const directAnonymous = await app.api.feature.identity({ input: undefined, headers: new Headers() })
    expect(httpAnonymous.userId).toBeNull()
    expect(httpAnonymous.requestMethod).toBeTruthy()
    expect(directAnonymous).toEqual({ userId: null, requestMethod: null })

    const signup = await app.handler(new Request("http://localhost/api/auth/sign-up/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "runtime@example.test", password: "password-12345", name: "Runtime User" }),
    }))
    expect(signup.status).toBe(200)
    const created = await signup.json() as { user: { id: string } }
    const cookie = signup.headers.get("set-cookie")
    expect(cookie).toBeTruthy()
    const authenticatedClient = createORPCClient(new RPCLink({
      url: "http://localhost/api/rpc",
      fetch: (request) => {
        const headers = new Headers(request.headers)
        headers.set("cookie", cookie as string)
        return app.handler(new Request(request, { headers }))
      },
    })) as RouterClient<{ feature: typeof identityRouter }>
    const httpAuthenticated = await authenticatedClient.feature.identity()
    const directAuthenticated = await app.api.feature.identity({ input: undefined, headers: { cookie: cookie as string } })
    expect(httpAuthenticated.userId).toBe(created.user.id)
    expect(directAuthenticated.userId).toBe(created.user.id)
    expect(directAuthenticated.requestMethod).toBeNull()

    const next = toNextJsHandler(app)
    const mounted = await next(new Request("http://localhost/not-found"))
    expect(mounted.status).toBe(404)
  })

  it("rejects a plugin namespace that would overwrite an application router key", () => {
    const appHandler = base.handler(() => "application")
    const pluginHandler = base.handler(() => "plugin")
    const feature = plugin({ id: "feature", handler: () => ({ api: { router: { status: pluginHandler } } }) })
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter
    const auth = {
      baseURL: "http://localhost",
      secret: "deesse-runtime-collision-test-secret-long-enough",
      emailAndPassword: { enabled: true },
    }

    expect(() => createDeesse({
      database,
      auth,
      api: { router: { feature: appHandler } },
      plugins: [feature()],
    }).paths).toThrow('Deesse plugin router namespace conflicts with application router key: feature')
  })

  it("rejects duplicate IDs, missing/self requirements, and dependency cycles before handlers run", () => {
    const handler = vi.fn(() => ({}))
    const auth = { baseURL: "http://localhost", secret: "deesse-plugin-validation-secret-long-enough" }
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter
    const feature = plugin({ id: "feature", handler })
    const featureDuplicate = plugin({ id: "feature", handler })
    const missing = plugin({ id: "missing", requires: ["provider"], handler })
    const self = plugin({ id: "self", requires: ["self"], handler })
    const left = plugin({ id: "left", requires: ["right"], handler })
    const right = plugin({ id: "right", requires: ["left"], handler })
    const create = <const TPlugins extends readonly AnyPlugin[]>(plugins: TPlugins) => createDeesse({ database, auth, plugins })

    expect(() => create([feature(), featureDuplicate()]).paths).toThrow("Duplicate Deesse plugin id: feature")
    expect(() => create([missing()]).paths).toThrow("Plugin missing requires missing plugin provider")
    expect(() => create([self()]).paths).toThrow("Deesse plugin dependency cycle at: self")
    expect(() => create([left(), right()]).paths).toThrow("Deesse plugin dependency cycle at:")
    expect(handler).not.toHaveBeenCalled()
  })

  it("runs required plugin handlers once in dependency order and rejects duplicate models", () => {
    const calls: string[] = []
    const provider = plugin({
      id: "provider",
      handler: () => {
        calls.push("provider")
        return {
          database: {
            schema: { first: { fields: { title: { type: "string" } } } },
          },
        }
      },
    })
    const consumer = plugin({
      id: "consumer",
      requires: ["provider"],
      handler: () => {
        calls.push("consumer")
        return {
          database: {
            schema: { second: { fields: { title: { type: "string" } } } },
          },
        }
      },
    })
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
      initializeSchema: vi.fn(),
    } satisfies DatabaseAdapter
    const auth = { baseURL: "http://localhost", secret: "deesse-plugin-order-secret-long-enough" }
    const runtime = createDeesse({ database, auth, plugins: [consumer(), provider()] })
    void runtime.paths
    expect(calls).toEqual(["provider", "consumer"])
    expect(database.initializeSchema).toHaveBeenCalledTimes(1)
    expect(Object.keys(database.initializeSchema.mock.calls[0]?.[0] ?? {})).toEqual(["first", "second"])

    const duplicateModel = plugin({
      id: "duplicate",
      handler: () => ({
        database: { schema: { first: { fields: { title: { type: "string" } } } } },
      }),
    })
    expect(() => createDeesse({ database, auth, plugins: [provider(), duplicateModel()] }).paths).toThrow("contributes duplicate database model: first")
  })

  it("passes Zod-defaulted plugin args to the handler exactly once", () => {
    let parseCount = 0
    const handler = vi.fn((_args: { limit: number }) => ({}))
    const configurable = plugin({
      id: "configured",
      args: z.object({ limit: z.number().default(10) }).transform((args) => {
        parseCount += 1
        return args
      }),
      handler,
    })
    const registration = configurable({})
    expect(registration.args).toEqual({})
    expect(parseCount).toBe(0)
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter

    const runtime = createDeesse({
      database,
      auth: { baseURL: "http://localhost", secret: "deesse-zod-args-test-secret-long-enough" },
      plugins: [registration],
    })
    void runtime.paths

    expect(registration.args).toEqual({})
    expect(parseCount).toBe(1)
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler).toHaveBeenCalledWith({ limit: 10 })
  })

  it("parses every plugin registration before invoking handlers", () => {
    const validHandler = vi.fn((_args: { limit: number }) => ({}))
    const handler = vi.fn((_args: { limit: number }) => ({}))
    const valid = plugin({ id: "valid", args: z.object({ limit: z.number() }), handler: validHandler })
    const configurable = plugin({
      id: "validated",
      args: z.object({ limit: z.number().default(10) }),
      handler,
    })
    const validRegistration = valid({ limit: 3 })
    const invalidRegistration = configurable({ limit: "not-a-number" } as never)
    expect(invalidRegistration.args).toEqual({ limit: "not-a-number" })

    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter

    expect(() => createDeesse({
      database,
      auth: { baseURL: "http://localhost", secret: "deesse-invalid-args-test-secret-long-enough" },
      plugins: [validRegistration, invalidRegistration],
    }).paths).toThrow()
    expect(validHandler).not.toHaveBeenCalled()
    expect(handler).not.toHaveBeenCalled()
  })

  it("rejects invalid plugin model declarations before schema initialization", () => {
    const initializeSchema = vi.fn()
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
      initializeSchema,
    } satisfies DatabaseAdapter
    const auth = { baseURL: "http://localhost", secret: "deesse-schema-validation-secret-long-enough" }
    const unknownTypeSchema = { posts: { fields: { title: { type: "unknown" } } } } as never
    const unknownIndexSchema = { posts: { fields: { title: { type: "string" } }, indexes: [{ fields: ["missing"] }] } } as never
    const invalidType = plugin({
      id: "invalid-type",
      handler: () => ({ database: { schema: unknownTypeSchema } }),
    })
    const invalidIndex = plugin({
      id: "invalid-index",
      handler: () => ({ database: { schema: unknownIndexSchema } }),
    })
    expect(() => createDeesse({ database, auth, plugins: [invalidType()] }).paths).toThrow("has an unsupported type")
    expect(() => createDeesse({ database, auth, plugins: [invalidIndex()] }).paths).toThrow("index references unknown field: missing")
    expect(initializeSchema).not.toHaveBeenCalled()
  })

  it("orders Deesse plugin contributions before native auth plugins and keeps explicit Next cookies last", () => {
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [], jwks: [] }),
    } satisfies DatabaseAdapter
    const contributing = plugin({ id: "auth-extension", handler: () => ({ auth: { serverPlugins: [username()] } }) })
    const app = createDeesse({
      database,
      auth: {
        baseURL: "http://localhost",
        secret: "deesse-auth-contribution-secret-long-enough",
        jwt: { issuer: "http://localhost" },
      },
      plugins: [contributing()],
    })
    expect((app.auth.options.plugins as { id: string }[]).map(({ id }) => id)).toEqual([
      "username",
      "jwt",
    ])
    expect(app.auth.api).toHaveProperty("isUsernameAvailable")
    expect((app.auth.options.plugins as { id: string }[]).map(({ id }) => id)).not.toContain("next-cookies")
  })

  it("adds Better Auth Admin only when the Deesse Admin plugin is selected, exactly once and before native auth plugins", () => {
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [], jwks: [] }),
    } satisfies DatabaseAdapter
    const defaults = createDeesse({
      database,
      auth: {
        baseURL: "http://localhost",
        secret: "deesse-admin-defaults-test-secret-long-enough",
        plugins: [],
      },
    })
    const defaultIds = defaults.auth.options.plugins?.map(({ id }) => String(id)) ?? []
    expect(defaultIds).not.toContain("admin")
    expect(defaultIds).not.toContain("jwt")
    expect(defaultIds).not.toContain("oauth-provider")
    expect(defaultIds).not.toContain("cimd")
    expect(defaultIds).not.toContain("api-key")
    expect(defaultIds).not.toContain("next-cookies")

    const usernameAuth = plugin({ id: "username-auth", handler: () => ({ auth: { serverPlugins: [username()] } }) })
    const withAdmin = createDeesse({
      database,
      auth: {
        baseURL: "http://localhost",
        secret: "deesse-admin-opt-in-test-secret-long-enough",
        jwt: { issuer: "http://localhost" },
        nextCookies: true,
      },
      plugins: [deesseAdmin({ defaultRole: "user", adminRoles: ["admin"] }), usernameAuth()],
    })
    const ids = withAdmin.auth.options.plugins?.map(({ id }) => String(id)) ?? []
    expect(ids[0]).toBe("admin")
    expect(ids.filter((id) => id === "admin")).toHaveLength(1)
    expect(ids).toEqual(["admin", "username", "jwt", "next-cookies"])
  })

  it("adds MCP and CIMD together only when auth.mcp is configured", () => {
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [], jwks: [] }),
    } satisfies DatabaseAdapter
    const app = createDeesse({
      database,
      auth: {
        baseURL: "http://localhost",
        secret: "deesse-mcp-options-test-secret-long-enough",
        jwt: { issuer: "http://localhost" },
        mcp: {
          options: {
            resource: "http://localhost:3001/api/v1/mcp",
            loginPage: "/oauth/login",
            consentPage: "/oauth/consent",
            scopes: ["openid", "profile"],
          },
          cimd: {
            fetchClientMetadataResource: async () => new Response("{}"),
            metadataProfile: "mcp-2026-07-28",
          },
        },
      },
    })
    expect((app.auth.options.plugins as { id: string }[]).map(({ id }) => id)).toEqual(["jwt", "oauth-provider", "cimd"])
  })

  it("rejects duplicate native Better Auth plugin IDs", () => {
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter
    const apiKeyPlugin = { id: "api-key" } as unknown as import("better-auth").BetterAuthPlugin
    const apiKeyExtension = plugin({ id: "api-key-extension", handler: () => ({ auth: { serverPlugins: [apiKeyPlugin] } }) })
    expect(() => createDeesse({
      database,
      auth: {
        baseURL: "http://localhost",
        secret: "deesse-api-key-duplicate-test-secret-long-enough",
        apiKey: apiKeyPlugin,
      },
      plugins: [apiKeyExtension()],
    }).paths).toThrow("Duplicate Better Auth plugin id: api-key")
  })

  it("rejects MCP capability configuration without its fitted login and consent routes", () => {
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter
    expect(() => createDeesse({
      database,
      auth: {
        baseURL: "http://localhost",
        secret: "deesse-mcp-required-routes-secret-long-enough",
        mcp: {
          options: {
            resource: "http://localhost:3001/api/v1/mcp",
          } as import("@better-auth/mcp").McpOptions,
          cimd: { fetchClientMetadataResource: async () => new Response("{}") },
        },
      },
    }).paths).toThrow("MCP auth requires a resource, loginPage, and consentPage")
  })

  it("rejects MCP configuration without the required JWT plugin", () => {
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter
    expect(() => createDeesse({
      database,
      auth: {
        baseURL: "http://localhost",
        secret: "deesse-mcp-jwt-required-secret-long-enough",
        mcp: {
          options: {
            resource: "http://localhost:3001/api/v1/mcp",
            loginPage: "/oauth/login",
            consentPage: "/oauth/consent",
          },
          cimd: { fetchClientMetadataResource: async () => new Response("{}") },
        },
      },
    }).paths).toThrow("MCP auth requires auth.jwt and either publicOrigin, API_BASE_URL, DEESSE_PUBLIC_ORIGIN, or an explicit jwt.issuer")
  })

  it("serializes invalid oRPC input and keeps request users isolated", async () => {
    const echo = base.input(z.object({ value: z.string() })).handler(({ input, context }) => ({ value: input.value, userId: context.user?.id ?? null }))
    const echoRouter = { echo }
    const feature = plugin({ id: "feature", handler: () => ({ api: { router: echoRouter } }) })
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter
    const app = createDeesse({
      database,
      auth: { baseURL: "http://localhost", secret: "deesse-request-scope-secret-long-enough", emailAndPassword: { enabled: true } },
      plugins: [feature()],
    })
    const client = createORPCClient(new RPCLink({ url: "http://localhost/api/rpc", fetch: (request, init) => app.handler(new Request(request, init)) })) as RouterClient<{ feature: typeof echoRouter }>
    await expect((client.feature.echo as unknown as (input: { value: number }) => Promise<unknown>)({ value: 1 })).rejects.toMatchObject({ code: "BAD_REQUEST" })

    const requestIdentity = async (email: string) => {
      const signup = await app.handler(new Request("http://localhost/api/auth/sign-up/email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password: "password-12345", name: email }),
      }))
      expect(signup.status).toBe(200)
      const body = await signup.json() as { user: { id: string } }
      const cookie = signup.headers.get("set-cookie")
      expect(cookie).toBeTruthy()
      const requestClient = createORPCClient(new RPCLink({
        url: "http://localhost/api/rpc",
        fetch: (request, init) => {
          const routedRequest = new Request(request, init as RequestInit | undefined)
          const headers = new Headers(routedRequest.headers)
          headers.set("cookie", cookie as string)
          return app.handler(new Request(routedRequest, { headers }))
        },
      })) as RouterClient<{ feature: typeof echoRouter }>
      const headers = new Headers({ cookie: cookie as string })
      return {
        id: body.user.id,
        response: await requestClient.feature.echo({ value: "request" }),
        directResponse: await app.api.feature.echo({ input: { value: "request" }, headers }),
      }
    }
    const [first, second] = await Promise.all([
      requestIdentity(`first-${crypto.randomUUID()}@example.test`),
      requestIdentity(`second-${crypto.randomUUID()}@example.test`),
    ])
    expect(first.response.userId).toBe(first.id)
    expect(second.response.userId).toBe(second.id)
    expect(first.directResponse.userId).toBe(first.id)
    expect(second.directResponse.userId).toBe(second.id)
    expect(first.directResponse).toEqual(first.response)
    expect(second.directResponse).toEqual(second.response)
    expect(first.response.userId).not.toBe(second.response.userId)
  })

  it("forwards request and response fields through the real Hono Next adapter", async () => {
    const hono = new Hono()
    hono.all("*", async (context) => {
      const body = await context.req.text()
      return context.json({ method: context.req.method, path: context.req.path, query: context.req.query("q"), body, cookie: context.req.header("cookie"), custom: context.req.header("x-smoke") }, 207, { "x-forwarded-response": "yes", "set-cookie": "smoke=1; Path=/" })
    })
    const next = toNextJsHandler({ handler: async (request) => await hono.fetch(request) })
    const response = await next(new Request("http://localhost/api/bridge?q=encoded%20value", {
      method: "PATCH",
      headers: { cookie: "session=abc", "content-type": "text/plain", "x-smoke": "request-header" },
      body: "request-body",
    }))
    expect(response.status).toBe(207)
    expect(response.headers.get("x-forwarded-response")).toBe("yes")
    expect(response.headers.get("set-cookie")).toContain("smoke=1")
    await expect(response.json()).resolves.toEqual({ method: "PATCH", path: "/api/bridge", query: "encoded value", body: "request-body", cookie: "session=abc", custom: "request-header" })
  })

  it("composes a configured runtime into a host Hono app and keeps the auth handler stateless", async () => {
    const authHandler = vi.fn(async (request: Request) => new Response(JSON.stringify({ path: new URL(request.url).pathname }), {
      status: 202,
      headers: { "content-type": "application/json", "x-auth-fixture": "stateless", "set-cookie": "fixture=1; Path=/" },
    }))
    const requestInfo = base.handler(({ context }) => ({ path: context.request ? new URL(context.request.url).pathname : null }))
    const hostRequestId = base.handler(({ context }) => context.host?.requestId ?? null)
    const runtime = createDeesse({
      database: {
        database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
        authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
      },
      auth: { baseURL: "http://localhost", secret: "deesse-host-composition-test-secret-long-enough" },
      paths: { auth: "/api/v1/auth", rpc: "/api/v1/rpc" },
      api: { router: { inspect: requestInfo, hostRequestId } },
    })
    vi.spyOn(runtime.auth, "handler").mockImplementation(authHandler)
    const host = new Hono<{ Variables: { requestId: string } }>()
    host.use("*", async (context, next) => {
      context.set("requestId", context.req.header("x-request-id") ?? "generated-host-id")
      await next()
      context.header("access-control-allow-origin", "https://example.test")
      context.header("x-host-middleware", "ran")
    })
    host.notFound((context) => context.text("host not found", 404))
    runtime.mount(host, { context: (context) => ({ requestId: context.get("requestId") }) })
    const next = toNextJsHandler({ handler: async (request) => host.fetch(request) })

    const standaloneAuthResponse = await runtime.handler(new Request("http://localhost/api/v1/auth/ping"))
    const authResponse = await next(new Request("http://localhost/api/v1/auth/ping"))
    expect(authResponse.status).toBe(202)
    expect(authResponse.status).toBe(standaloneAuthResponse.status)
    expect(authResponse.headers.get("x-auth-fixture")).toBe("stateless")
    expect(authResponse.headers.get("x-auth-fixture")).toBe(standaloneAuthResponse.headers.get("x-auth-fixture"))
    expect(authResponse.headers.get("set-cookie")).toContain("fixture=1")
    expect(authResponse.headers.get("set-cookie")).toBe(standaloneAuthResponse.headers.get("set-cookie"))
    expect(authResponse.headers.get("access-control-allow-origin")).toBe("https://example.test")
    expect(authResponse.headers.get("x-host-middleware")).toBe("ran")
    await expect(authResponse.json()).resolves.toEqual({ path: "/api/v1/auth/ping" })
    await expect(standaloneAuthResponse.json()).resolves.toEqual({ path: "/api/v1/auth/ping" })

    const requestedUrls: string[] = []
    let parityRequest: Request | undefined
    let rpcResponse: Response | undefined
    const client = createORPCClient(new RPCLink({
      url: "http://localhost/api/v1/rpc",
      fetch: async (request, init): Promise<Response> => {
        const forwardedRequest = new Request(request, init)
        requestedUrls.push(new URL(forwardedRequest.url).pathname)
        const headers = new Headers(forwardedRequest.headers)
        headers.set("x-request-id", "req-fixture-17")
        const hostRequest = new Request(forwardedRequest, { headers })
        const requestForParity = hostRequest.clone()
        const response = await next(hostRequest)
        if (!parityRequest) {
          parityRequest = requestForParity
          rpcResponse = response.clone()
        }
        return response
      },
    })) as RouterClient<{ inspect: typeof requestInfo; hostRequestId: typeof hostRequestId }>
    await expect(client.inspect()).resolves.toEqual({ path: "/api/v1/rpc/inspect" })
    await expect(client.hostRequestId()).resolves.toBe("req-fixture-17")
    expect(requestedUrls).toEqual(["/api/v1/rpc/inspect", "/api/v1/rpc/hostRequestId"])
    if (!parityRequest || !rpcResponse) throw new Error("The host RPC request did not produce a response")
    const standaloneRpcResponse = await runtime.handler(parityRequest.clone())
    expect(rpcResponse.status).toBe(standaloneRpcResponse.status)
    expect(rpcResponse.headers.get("content-type")).toBe(standaloneRpcResponse.headers.get("content-type"))
    await expect(rpcResponse.text()).resolves.toBe(await standaloneRpcResponse.text())
    expect(rpcResponse.headers.get("access-control-allow-origin")).toBe("https://example.test")
    expect(rpcResponse.headers.get("x-host-middleware")).toBe("ran")
    const unmatchedRpc = await next(new Request("http://localhost/api/v1/rpc/missing"))
    expect(unmatchedRpc.status).toBe(404)
    await expect(unmatchedRpc.text()).resolves.toBe("host not found")
    expect(authHandler).toHaveBeenCalledTimes(2)
  })

  it("fails closed for invalid paths and auth path mismatches", () => {
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter
    const auth = { baseURL: "http://localhost", secret: "deesse-invalid-path-test-secret-long-enough" }
    expect(() => createDeesse({ database, auth, paths: { auth: "https://evil.example/api/auth" } }).paths).toThrow("Invalid Deesse auth path")
    expect(() => createDeesse({ database, auth: { ...auth, basePath: "/different/auth" } }).paths).toThrow("must match Deesse auth path")
    expect(() => createDeesse({
      database,
      auth: { secret: auth.secret },
      paths: { auth: "/api/v1/auth", rpc: "/api/v1/rpc" },
    }).paths).toThrow("Custom Deesse auth path /api/v1/auth needs an explicit Better Auth baseURL")
    expect(() => createDeesse({
      database,
      auth: { ...auth, baseURL: "http://localhost/api/auth", basePath: "/api/v1/auth" },
      paths: { auth: "/api/v1/auth", rpc: "/api/v1/rpc" },
    }).paths).toThrow("Better Auth baseURL path must match Deesse auth path")
    expect(() => createClient({
      server: deesseServer<{ api: object }>(),
      baseURL: "http://localhost/api/auth",
      paths: { auth: "/api/v1/auth", rpc: "/api/v1/rpc" },
    })).toThrow("Better Auth client baseURL path must match Deesse auth path")
  })

  it("rejects a Better Auth JWT issuer that disagrees with the canonical resolved issuer", () => {
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter

    expect(() => createDeesse({
      database,
      auth: {
        baseURL: "http://localhost",
        secret: "deesse-issuer-test-secret-long-enough",
        jwt: { issuer: "https://other.example.test/api/v2/auth" },
      },
      publicOrigin: "https://api.example.test",
      paths: { apiPrefix: "/api/v2" },
    }).paths).toThrow("Better Auth JWT issuer must match the configured Deesse issuer https://api.example.test/api/v2/auth")
    expect(() => createDeesse({
      database,
      auth: {
        baseURL: "http://localhost",
        secret: "deesse-issuer-test-secret-long-enough",
        jwt: { issuer: "ftp://auth.example.test" },
      },
    }).paths).toThrow("Better Auth JWT issuer must be an HTTP or HTTPS URL")
  })

  it("can leave RPC ownership with the host without resolving an unused Deesse session", async () => {
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter
    const runtime = createDeesse({
      database,
      auth: { baseURL: "http://localhost", secret: "deesse-host-owned-rpc-secret-long-enough" },
      paths: { auth: "/api/v1/auth", rpc: "/api/v1/rpc" },
    })
    const host = new Hono()
    host.post("/api/v1/rpc/*", (context) => context.text("product RPC"))
    runtime.mount(host, { rpc: false })

    const getSession = vi.spyOn(runtime.auth.api, "getSession")
    const response = await host.request("/api/v1/rpc/templates/list", { method: "POST" })

    expect(response.status).toBe(200)
    await expect(response.text()).resolves.toBe("product RPC")
    expect(getSession).not.toHaveBeenCalled()
  })

  it("mounts the configured RPC path through one host-owned product handler", async () => {
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter
    const runtime = createDeesse({
      database,
      auth: { baseURL: "http://localhost", secret: "deesse-rpc-bridge-secret-long-enough" },
      paths: { auth: "/api/v1/auth", rpc: "/api/v1/rpc" },
    })
    const host = new Hono()
    const calls: string[] = []
    runtime.mount(host, {
      rpcHandler: (context) => {
        calls.push(`${context.req.method} ${context.req.path}`)
        return context.text("product RPC")
      },
    })

    const getSession = vi.spyOn(runtime.auth.api, "getSession")
    const response = await host.request("/api/v1/rpc/organization/create", { method: "POST" })

    expect(response.status).toBe(200)
    await expect(response.text()).resolves.toBe("product RPC")
    expect(calls).toEqual(["POST /api/v1/rpc/organization/create"])
    expect(getSession).not.toHaveBeenCalled()
  })
})

describe("Deesse public origin", () => {
  beforeEach(() => vi.stubEnv("API_BASE_URL", ""))

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  const jwtPluginOptions = (runtime: { auth: { options: object } }) => {
    const plugins = (runtime.auth.options as { plugins?: { id: string; options?: { jwt?: { issuer?: string } } }[] }).plugins ?? []
    return plugins.find((plugin) => plugin.id === "jwt")?.options
  }

  it("derives the issuer from DEESSE_PUBLIC_ORIGIN when publicOrigin is omitted, and JWT uses the same value", () => {
    vi.stubEnv("API_BASE_URL", "")
    vi.stubEnv("DEESSE_PUBLIC_ORIGIN", "https://api.example.test")
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [], jwks: [] }),
    } satisfies DatabaseAdapter
    const runtime = createDeesse({
      database,
      auth: { secret: "deesse-env-origin-test-secret-long-enough", jwt: {} },
    })

    expect(runtime.issuer).toBe("https://api.example.test/api/auth")
    expect(jwtPluginOptions(runtime)?.jwt?.issuer).toBe(runtime.issuer)
  })

  it("lets an explicit publicOrigin win over DEESSE_PUBLIC_ORIGIN", () => {
    vi.stubEnv("API_BASE_URL", "https://api-default.example.test")
    vi.stubEnv("DEESSE_PUBLIC_ORIGIN", "https://env.example.test")
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [], jwks: [] }),
    } satisfies DatabaseAdapter
    const runtime = createDeesse({
      database,
      auth: { secret: "deesse-explicit-origin-test-secret-long-enough", jwt: {} },
      publicOrigin: "https://explicit.example.test",
    })

    expect(runtime.issuer).toBe("https://explicit.example.test/api/auth")
    expect(jwtPluginOptions(runtime)?.jwt?.issuer).toBe("https://explicit.example.test/api/auth")
  })

  it("uses the existing product API origin as a framework environment default", () => {
    vi.stubEnv("API_BASE_URL", "https://api-configured.example.test")
    vi.stubEnv("DEESSE_PUBLIC_ORIGIN", "")
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [], jwks: [] }),
    } satisfies DatabaseAdapter
    const runtime = createDeesse({
      database,
      auth: { secret: "deesse-api-origin-default-test-secret-long-enough", jwt: {} },
    })

    expect(runtime.issuer).toBe("https://api-configured.example.test/api/auth")
    expect(jwtPluginOptions(runtime)?.jwt?.issuer).toBe(runtime.issuer)
  })

  it.each([
    ["a path", "https://api.example.test/path", "must be an origin without credentials, path, query, or fragment"],
    ["a query", "https://api.example.test?next=1", "must be an origin without credentials, path, query, or fragment"],
    ["credentials", "https://user:secret@api.example.test", "must be an origin without credentials, path, query, or fragment"],
    ["a non-HTTP scheme", "ftp://api.example.test", "must use HTTP or HTTPS"],
  ])("rejects DEESSE_PUBLIC_ORIGIN with %s", (_label, value, message) => {
    vi.stubEnv("API_BASE_URL", "")
    vi.stubEnv("DEESSE_PUBLIC_ORIGIN", value)
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter

    expect(() => createDeesse({
      database,
      auth: { secret: "deesse-invalid-env-origin-secret-long-enough", jwt: {} },
    }).paths).toThrow(message)
  })

  it("fails clearly when JWT is enabled and neither publicOrigin nor DEESSE_PUBLIC_ORIGIN is set", () => {
    vi.stubEnv("API_BASE_URL", "")
    vi.stubEnv("DEESSE_PUBLIC_ORIGIN", "")
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter

    expect(() => createDeesse({
      database,
      auth: { secret: "deesse-missing-origin-secret-long-enough", jwt: {} },
    }).paths).toThrow("Deesse JWT requires a public origin: set publicOrigin, API_BASE_URL, DEESSE_PUBLIC_ORIGIN, or an explicit jwt.issuer")
  })

  it("keeps an explicit jwt.issuer as a valid origin source without publicOrigin", () => {
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [], jwks: [] }),
    } satisfies DatabaseAdapter
    const runtime = createDeesse({
      database,
      auth: { secret: "deesse-explicit-issuer-only-secret-long-enough", jwt: { issuer: "https://issuer.example.test/api/auth" } },
    })

    expect(runtime.issuer).toBe("https://issuer.example.test/api/auth")
  })

  it("leaves the no-auth composition unchanged when no origin is configured", () => {
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    } satisfies DatabaseAdapter
    const runtime = createDeesse({
      database,
      auth: { secret: "deesse-no-auth-origin-secret-long-enough" },
    })

    expect(runtime.issuer).toBeUndefined()
  })

  it("gives Better Auth, JWT and MCP one shared issuer", () => {
    vi.stubEnv("DEESSE_PUBLIC_ORIGIN", "https://api.example.test")
    const database = {
      database: { capabilities: { transactions: true as const } } as unknown as DeesseDatabaseService,
      authAdapter: memoryAdapter({ user: [], session: [], account: [], verification: [], jwks: [] }),
    } satisfies DatabaseAdapter
    const runtime = createDeesse({
      database,
      auth: {
        secret: "deesse-shared-issuer-secret-long-enough",
        jwt: {},
        mcp: {
          options: {
            resource: "https://api.example.test/api/mcp",
            loginPage: "/oauth/login",
            consentPage: "/oauth/consent",
          },
          cimd: { fetchClientMetadataResource: async () => new Response("{}") },
        },
      },
    })
    const pluginIds = (runtime.auth.options as { plugins?: { id: string }[] }).plugins?.map(({ id }) => id) ?? []

    expect(runtime.issuer).toBe("https://api.example.test/api/auth")
    expect(runtime.auth.options).toHaveProperty("basePath", "/api/auth")
    expect(jwtPluginOptions(runtime)?.jwt?.issuer).toBe(runtime.issuer)
    expect(pluginIds).toEqual(["jwt", "oauth-provider", "cimd"])
  })
})
