import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

import { resolveApiTestDisposableDatabaseUrl } from "../disposable-database-url.js"

const fixtureScript = fileURLToPath(
  new URL("../fixtures/first-party-session.mjs", import.meta.url),
)

const apiTestEnvironment = (
  url: string | undefined,
  ci: string,
  optedIn = true,
) => ({
  API_TEST_DATABASE_URL: url,
  API_TEST_DATABASE_DISPOSABLE: optedIn ? "true" : "false",
  CI: ci,
})

const validateFixtureScript = (url: string, ci: string) =>
  spawnSync(process.execPath, [fixtureScript, "validate"], {
    encoding: "utf8",
    env: {
      ...process.env,
      API_TEST_DATABASE_DISPOSABLE: "true",
      API_TEST_DATABASE_URL: url,
      CI: ci,
    },
  })

describe("API integration database probe isolation", () => {
  it("ignores inherited DATABASE_URL and TEST_DATABASE_URL", () => {
    expect(
      resolveApiTestDisposableDatabaseUrl(undefined, {
        DATABASE_URL: "postgresql://test:test@127.0.0.1:5432/shared",
        TEST_DATABASE_URL: "postgresql://test:test@127.0.0.1:5432/shared",
        API_TEST_DATABASE_DISPOSABLE: "true",
        CI: "true",
      }),
    ).toBeUndefined()
  })

  it("requires the CI service database name in addition to opt-in and loopback", () => {
    const invalidUrl =
      "postgresql://test:test@127.0.0.1:5432/deesse_pr724_parity"
    const expectedUrl = "postgresql://test:test@localhost:5432/test"

    expect(
      resolveApiTestDisposableDatabaseUrl(
        invalidUrl,
        apiTestEnvironment(invalidUrl, "true"),
      ),
    ).toBeUndefined()
    expect(
      resolveApiTestDisposableDatabaseUrl(
        expectedUrl,
        apiTestEnvironment(expectedUrl, "true"),
      ),
    ).toBe(expectedUrl)
    expect(
      resolveApiTestDisposableDatabaseUrl(
        expectedUrl,
        apiTestEnvironment(expectedUrl, "true", false),
      ),
    ).toBeUndefined()
  })

  it("accepts only the exact named local parity database outside CI", () => {
    const localUrl =
      "postgresql://test:test@127.0.0.1:5432/deesse_pr724_parity"
    const ciUrl = "postgresql://test:test@127.0.0.1:5432/test"

    expect(
      resolveApiTestDisposableDatabaseUrl(
        localUrl,
        apiTestEnvironment(localUrl, "false"),
      ),
    ).toBe(localUrl)
    expect(
      resolveApiTestDisposableDatabaseUrl(
        ciUrl,
        apiTestEnvironment(ciUrl, "false"),
      ),
    ).toBeUndefined()
  })

  it("keeps API unit workers on the unreachable URL even with CI opt-in inputs", () => {
    expect(process.env.DATABASE_URL).toBe(
      "postgresql://test:test@127.0.0.1:1/deesse_api_unit_test",
    )
    expect(process.env.TEST_DATABASE_URL).toBe(
      "postgresql://test:test@127.0.0.1:1/deesse_api_unit_test",
    )
  })

  it("fixture CLI rejects wrongly named CI loopback DBs and accepts /test", () => {
    const wrong = validateFixtureScript(
      "postgresql://test:test@127.0.0.1:5432/not-disposable",
      "true",
    )
    expect(wrong.status).not.toBe(0)
    expect(wrong.stderr).toContain("must be named /test")
    expect(wrong.stderr).not.toContain("ECONNREFUSED")

    const expected = validateFixtureScript(
      "postgresql://test:test@127.0.0.1:5432/test",
      "true",
    )
    expect(expected.status).toBe(0)
    expect(expected.stdout).toContain("URL accepted")
  })

  it("fixture CLI accepts only the named local parity DB outside CI", () => {
    const wrong = validateFixtureScript(
      "postgresql://test:test@127.0.0.1:5432/test",
      "false",
    )
    expect(wrong.status).not.toBe(0)
    expect(wrong.stderr).toContain("must be named /deesse_pr724_parity")

    const expected = validateFixtureScript(
      "postgresql://test:test@127.0.0.1:5432/deesse_pr724_parity",
      "false",
    )
    expect(expected.status).toBe(0)
    expect(expected.stdout).toContain("URL accepted")
  })
})
