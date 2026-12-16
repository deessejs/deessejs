import { describe, expect, it } from "vitest"

import { resolveFirstPartyParityDatabaseUrl } from "@/tests/unit-env.js"

const appEnvironment = (ci: string, optedIn = true) => ({
  API_TEST_DATABASE_DISPOSABLE: optedIn ? "true" : "false",
  CI: ci,
})

describe("first-party parity database selection", () => {
  it("keeps app unit workers on the unreachable URL for a wrongly named CI DB", () => {
    expect(process.env.DATABASE_URL).toBe(
      "postgresql://test:test@127.0.0.1:1/deesse_app_unit_test",
    )
    expect(process.env.TEST_DATABASE_URL).toBe(
      "postgresql://test:test@127.0.0.1:1/deesse_app_unit_test",
    )
  })

  it("accepts only CI's explicit /test service database", () => {
    const expectedUrl = "postgresql://test:test@localhost:5432/test"
    const wrongUrl =
      "postgresql://test:test@127.0.0.1:5432/deesse_pr724_parity"

    expect(
      resolveFirstPartyParityDatabaseUrl(expectedUrl, appEnvironment("true")),
    ).toBe(expectedUrl)
    expect(
      resolveFirstPartyParityDatabaseUrl(wrongUrl, appEnvironment("true")),
    ).toBeUndefined()
    expect(
      resolveFirstPartyParityDatabaseUrl(
        expectedUrl,
        appEnvironment("true", false),
      ),
    ).toBeUndefined()
  })

  it("accepts only the named local fixture outside CI", () => {
    const expectedUrl =
      "postgresql://test:test@127.0.0.1:5432/deesse_pr724_parity"
    const wrongUrl = "postgresql://test:test@127.0.0.1:5432/test"

    expect(
      resolveFirstPartyParityDatabaseUrl(expectedUrl, appEnvironment("false")),
    ).toBe(expectedUrl)
    expect(
      resolveFirstPartyParityDatabaseUrl(wrongUrl, appEnvironment("false")),
    ).toBeUndefined()
  })
})
