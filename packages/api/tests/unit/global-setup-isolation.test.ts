import { afterEach, describe, expect, it, vi } from "vitest"

import { resolveDisposableDatabaseUrl } from "../globalSetup.js"

describe("API integration database probe isolation", () => {
  afterEach(() => vi.unstubAllEnvs())

  it("ignores inherited DATABASE_URL and TEST_DATABASE_URL values", () => {
    vi.stubEnv("DATABASE_URL", "postgresql://test:test@127.0.0.1:5432/shared")
    vi.stubEnv("TEST_DATABASE_URL", "postgresql://test:test@127.0.0.1:5432/shared")
    vi.stubEnv("API_TEST_DATABASE_URL", "")
    vi.stubEnv("API_TEST_DATABASE_DISPOSABLE", "")

    expect(resolveDisposableDatabaseUrl()).toBeUndefined()
  })

  it("accepts only an explicitly named disposable loopback URL", () => {
    vi.stubEnv("CI", "")
    vi.stubEnv(
      "API_TEST_DATABASE_URL",
      "postgresql://test:test@127.0.0.1:5432/deesse_pr724_fixture",
    )
    vi.stubEnv("API_TEST_DATABASE_DISPOSABLE", "true")

    expect(resolveDisposableDatabaseUrl()).toBe(
      "postgresql://test:test@127.0.0.1:5432/deesse_pr724_fixture",
    )

    vi.stubEnv("API_TEST_DATABASE_URL", "postgresql://test:test@127.0.0.1:5432/test")
    expect(resolveDisposableDatabaseUrl()).toBeUndefined()

    vi.stubEnv(
      "API_TEST_DATABASE_URL",
      "postgresql://test:test@db.example.invalid:5432/shared",
    )
    expect(resolveDisposableDatabaseUrl()).toBeUndefined()
  })
})
