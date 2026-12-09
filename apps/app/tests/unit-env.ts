const unitDatabaseUrl = "postgresql://test:test@127.0.0.1:1/deesse_app_unit_test"

const parityDatabaseUrl = process.env.FIRST_PARTY_PARITY_DATABASE_URL
const parityDatabaseHost = (() => {
  if (
    process.env.API_TEST_DATABASE_DISPOSABLE !== "true" ||
    !parityDatabaseUrl
  ) {
    return undefined
  }
  try {
    const parsedUrl = new URL(parityDatabaseUrl)
    const isLoopback =
      parsedUrl.hostname === "localhost" || parsedUrl.hostname === "127.0.0.1"
    const isCiService = process.env.CI === "true"
    const isNamedLocalFixture = parsedUrl.pathname.startsWith("/deesse_pr724_")
    return isLoopback && (isCiService || isNamedLocalFixture)
      ? parityDatabaseUrl
      : undefined
  } catch {
    return undefined
  }
})()

const databaseUrl = parityDatabaseHost ?? unitDatabaseUrl
process.env.DATABASE_URL = databaseUrl
process.env.TEST_DATABASE_URL = databaseUrl
process.env.BETTER_AUTH_SECRET ??=
  "unit-test-secret-which-is-long-enough"
process.env.FIRST_PARTY_READY_DATABASE = parityDatabaseHost ? "true" : "false"
