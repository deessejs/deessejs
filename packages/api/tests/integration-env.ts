const fallbackDatabaseUrl =
  "postgresql://test:test@127.0.0.1:1/deesse_api_integration_test"

const disposableDatabaseUrl = process.env.API_TEST_DATABASE_URL
const disposableDatabaseHost = (() => {
  if (process.env.API_TEST_DATABASE_DISPOSABLE !== "true" || !disposableDatabaseUrl) {
    return undefined
  }
  try {
    const parsedUrl = new URL(disposableDatabaseUrl)
    const isLoopback =
      parsedUrl.hostname === "localhost" || parsedUrl.hostname === "127.0.0.1"
    const isCiService = process.env.CI === "true"
    const isNamedLocalFixture = parsedUrl.pathname.startsWith("/deesse_pr724_")
    return isLoopback && (isCiService || isNamedLocalFixture)
      ? disposableDatabaseUrl
      : undefined
  } catch {
    return undefined
  }
})()

const databaseUrl = disposableDatabaseHost ?? fallbackDatabaseUrl
process.env.DATABASE_URL = databaseUrl
process.env.TEST_DATABASE_URL = databaseUrl
process.env.BETTER_AUTH_SECRET ??=
  "unit-test-secret-which-is-long-enough"
