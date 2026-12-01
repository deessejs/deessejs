import { beforeEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({ clients: [] as Array<Record<string, unknown>> }))

vi.mock("@upstash/redis", () => ({
  Redis: class {
    constructor(options: Record<string, unknown>) {
      state.clients.push(options)
    }
  },
}))

import { createCache } from "../src/client.js"

describe("cache service construction", () => {
  beforeEach(() => {
    state.clients.length = 0
  })

  it("reuses one Redis client and keeps the configured timeout explicit", () => {
    const config = {
      url: "https://cache-test.upstash.io",
      token: "token-client-reuse-test",
      hmacSecret: "secret-client-reuse-test",
      environment: "test" as const,
    }

    const first = createCache(config)
    const second = createCache(config)

    expect(first).toBe(second)
    expect(state.clients).toHaveLength(1)
    expect(state.clients[0]).toMatchObject({
      url: config.url,
      token: config.token,
      enableTelemetry: false,
    })
    expect(state.clients[0]?.signal).toEqual(expect.any(Function))
  })

  it("rejects non-HTTPS URLs and missing credentials", () => {
    expect(() =>
      createCache({
        url: "http://cache-test.upstash.io",
        token: "token-client-invalid-test",
        hmacSecret: "secret-client-invalid-test",
        environment: "test",
      }),
    ).toThrow(/HTTPS/)
    expect(() =>
      createCache({
        url: "https://cache-test.upstash.io",
        token: "",
        hmacSecret: "secret-client-invalid-test",
        environment: "test",
      }),
    ).toThrow(/required/)
  })
})
