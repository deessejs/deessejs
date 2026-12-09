const unitDatabaseUrl = "postgresql://test:test@127.0.0.1:1/deesse_app_unit_test"

type ParityDatabaseEnvironment = Readonly<{
  API_TEST_DATABASE_DISPOSABLE?: string | undefined
  CI?: string | undefined
}>

export const resolveFirstPartyParityDatabaseUrl = (
  url: string | undefined,
  environment: ParityDatabaseEnvironment,
): string | undefined => {
  if (environment.API_TEST_DATABASE_DISPOSABLE !== "true" || !url) {
    return undefined
  }
  try {
    const parsedUrl = new URL(url)
    const isLoopback =
      parsedUrl.hostname === "localhost" || parsedUrl.hostname === "127.0.0.1"
    const expectedDatabaseName =
      environment.CI === "true" ? "/test" : "/deesse_pr724_parity"
    return isLoopback && parsedUrl.pathname === expectedDatabaseName
      ? url
      : undefined
  } catch {
    return undefined
  }
}

const parityDatabaseUrl = resolveFirstPartyParityDatabaseUrl(
  process.env.FIRST_PARTY_PARITY_DATABASE_URL,
  {
    API_TEST_DATABASE_DISPOSABLE:
      process.env.API_TEST_DATABASE_DISPOSABLE,
    CI: process.env.CI,
  },
)

const databaseUrl = parityDatabaseUrl ?? unitDatabaseUrl
process.env.DATABASE_URL = databaseUrl
process.env.TEST_DATABASE_URL = databaseUrl
process.env.BETTER_AUTH_SECRET ??=
  "unit-test-secret-which-is-long-enough"
process.env.FIRST_PARTY_READY_DATABASE = parityDatabaseUrl ? "true" : "false"
