import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const middlewareCalls = vi.hoisted(() => ({
  requestIdFactory: 0,
  requestIdExecution: 0,
  randomUUID: 0,
  secureHeadersFactory: 0,
  secureHeadersExecution: 0,
  corsFactory: 0,
  corsExecution: 0,
}))

vi.mock("node:crypto", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:crypto")>()
  return {
    ...actual,
    randomUUID: (...args: Parameters<typeof actual.randomUUID>) => {
      middlewareCalls.randomUUID += 1
      return actual.randomUUID(...args)
    },
  }
})

vi.mock("../../src/http/index.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/http/index.js")>()
  return {
    ...actual,
    requestId: () => {
      middlewareCalls.requestIdFactory += 1
      const middleware = actual.requestId()
      return async (context: Parameters<typeof middleware>[0], next: Parameters<typeof middleware>[1]) => {
        middlewareCalls.requestIdExecution += 1
        return middleware(context, next)
      }
    },
  }
})

vi.mock("hono/secure-headers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("hono/secure-headers")>()
  return {
    ...actual,
    secureHeaders: (...args: Parameters<typeof actual.secureHeaders>) => {
      middlewareCalls.secureHeadersFactory += 1
      const middleware = actual.secureHeaders(...args)
      return async (context: Parameters<typeof middleware>[0], next: Parameters<typeof middleware>[1]) => {
        middlewareCalls.secureHeadersExecution += 1
        return middleware(context, next)
      }
    },
  }
})

vi.mock("hono/cors", async (importOriginal) => {
  const actual = await importOriginal<typeof import("hono/cors")>()
  return {
    ...actual,
    cors: (...args: Parameters<typeof actual.cors>) => {
      middlewareCalls.corsFactory += 1
      const middleware = actual.cors(...args)
      return async (context: Parameters<typeof middleware>[0], next: Parameters<typeof middleware>[1]) => {
        middlewareCalls.corsExecution += 1
        return middleware(context, next)
      }
    },
  }
})

import { getDeesse } from "@workspace/deesse"
import { API_AUTH_PATH } from "../../src/constants/base-path.js"
import { api as productApi } from "../../src/index.js"
import { apiHost } from "../../src/host.js"

describe("first-party API host composition", () => {
  beforeEach(() => {
    middlewareCalls.requestIdExecution = 0
    middlewareCalls.randomUUID = 0
    middlewareCalls.secureHeadersExecution = 0
    middlewareCalls.corsExecution = 0
  })

  afterEach(() => vi.restoreAllMocks())

  it("creates one request ID middleware and runs outer middleware once before product fallback", async () => {
    expect(new URL(process.env.DATABASE_URL ?? "").hostname).toBe("127.0.0.1")
    expect(middlewareCalls.requestIdFactory).toBe(0)
    expect(middlewareCalls.secureHeadersFactory).toBe(0)
    expect(middlewareCalls.corsFactory).toBe(0)

    const productFetch = vi.spyOn(productApi, "fetch")
    const response = await apiHost.request("/api/v1/no-such-route", {
      headers: {
        origin: "https://deessejs.com",
        "x-request-id": "host-request-123",
      },
    })

    expect(middlewareCalls.requestIdFactory).toBe(1)
    expect(middlewareCalls.secureHeadersFactory).toBe(1)
    expect(middlewareCalls.corsFactory).toBe(1)
    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toMatchObject({
      code: "NOT_FOUND",
      requestId: "host-request-123",
    })
    expect(response.headers.get("x-request-id")).toBe("host-request-123")
    expect(productFetch).toHaveBeenCalledTimes(1)
    expect(productFetch.mock.calls[0]?.[0].headers.get("x-request-id")).toBe("host-request-123")
    expect(response.headers.get("access-control-allow-origin")).toBe("https://deessejs.com")
    expect(response.headers.get("x-content-type-options")).toBe("nosniff")
    expect(middlewareCalls.requestIdExecution).toBe(1)
    expect(middlewareCalls.secureHeadersExecution).toBe(1)
    expect(middlewareCalls.corsExecution).toBe(1)
    expect(middlewareCalls.randomUUID).toBe(0)
  })

  it("forwards request ID context and resolves one session for protected RPC", async () => {
    const getSession = vi.spyOn(getDeesse().auth.api, "getSession").mockResolvedValue(null)
    const productFetch = vi.spyOn(productApi, "fetch")
    const response = await apiHost.request("/api/v1/rpc/organization/bySlug", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-request-id": "protected-rpc-123",
      },
      body: JSON.stringify({ json: { slug: "read-only-missing-fixture" } }),
    })
    const requestId = response.headers.get("x-request-id")

    expect(response.status).toBe(401)
    expect(requestId).toBe("protected-rpc-123")
    await expect(response.json()).resolves.toMatchObject({ json: { defined: false, code: "UNAUTHORIZED" } })
    expect(getSession).toHaveBeenCalledTimes(1)
    expect(productFetch).toHaveBeenCalledTimes(1)
    expect(productFetch.mock.calls[0]?.[0].headers.get("x-request-id")).toBe("protected-rpc-123")
    expect(middlewareCalls.requestIdExecution).toBe(1)
    expect(middlewareCalls.secureHeadersExecution).toBe(1)
    expect(middlewareCalls.corsExecution).toBe(1)
    expect(middlewareCalls.randomUUID).toBe(0)
  })

  it("dispatches auth through Deesse and keeps direct plus unmatched paths on one product fallback", async () => {
    const authHandler = vi.spyOn(getDeesse().auth, "handler")
    const productFetch = vi.spyOn(productApi, "fetch")

    expect(API_AUTH_PATH).toBe(getDeesse().paths.auth)
    const authResponse = await apiHost.request(`${API_AUTH_PATH}/get-session`, {
      headers: { "x-request-id": "host-auth-123" },
    })
    expect(authResponse.status).toBe(200)
    await expect(authResponse.json()).resolves.toBeNull()
    expect(authHandler).toHaveBeenCalledTimes(1)
    expect(productFetch).not.toHaveBeenCalled()
    expect(authResponse.headers.get("x-request-id")).toBe("host-auth-123")
    expect(middlewareCalls.requestIdExecution).toBe(1)
    expect(middlewareCalls.secureHeadersExecution).toBe(1)
    expect(middlewareCalls.corsExecution).toBe(1)

    authHandler.mockClear()
    middlewareCalls.requestIdExecution = 0
    middlewareCalls.secureHeadersExecution = 0
    middlewareCalls.corsExecution = 0

    const directResponse = await apiHost.request("/api/v1/health", {
      headers: { "x-request-id": "host-direct-123" },
    })
    expect(directResponse.status).toBe(200)
    expect(directResponse.headers.get("x-request-id")).toBe("host-direct-123")
    expect(authHandler).not.toHaveBeenCalled()
    expect(productFetch).toHaveBeenCalledTimes(1)
    expect(productFetch.mock.calls[0]?.[0].url).toContain("/api/v1/health")
    expect(middlewareCalls.requestIdExecution).toBe(1)
    expect(middlewareCalls.secureHeadersExecution).toBe(1)
    expect(middlewareCalls.corsExecution).toBe(1)

    productFetch.mockClear()
    middlewareCalls.requestIdExecution = 0
    middlewareCalls.secureHeadersExecution = 0
    middlewareCalls.corsExecution = 0
    const missingResponse = await apiHost.request("/api/v1/unknown-dispatch", {
      headers: { "x-request-id": "host-unknown-123" },
    })
    expect(missingResponse.status).toBe(404)
    expect(missingResponse.headers.get("x-request-id")).toBe("host-unknown-123")
    expect(productFetch).toHaveBeenCalledTimes(1)
    expect(middlewareCalls.requestIdExecution).toBe(1)
    expect(middlewareCalls.secureHeadersExecution).toBe(1)
    expect(middlewareCalls.corsExecution).toBe(1)
  })

  it("generates one safe ID for invalid input and forwards it into product fallback context", async () => {
    const productFetch = vi.spyOn(productApi, "fetch")
    const response = await apiHost.request("/api/v1/no-such-route", {
      headers: { "x-request-id": "x".repeat(129) },
    })
    const requestId = response.headers.get("x-request-id")

    expect(response.status).toBe(404)
    expect(requestId).toMatch(/^[0-9a-f-]{36}$/i)
    await expect(response.json()).resolves.toMatchObject({
      code: "NOT_FOUND",
      requestId,
    })
    expect(productFetch).toHaveBeenCalledTimes(1)
    expect(productFetch.mock.calls[0]?.[0].headers.get("x-request-id")).toBe(requestId)
    expect(middlewareCalls.randomUUID).toBe(1)
    expect(middlewareCalls.requestIdExecution).toBe(1)
    expect(middlewareCalls.secureHeadersExecution).toBe(1)
    expect(middlewareCalls.corsExecution).toBe(1)
  })
})
