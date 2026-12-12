import { resolveApiTestDisposableDatabaseUrl } from "./disposable-database-url.js"

const fallbackDatabaseUrl =
  "postgresql://test:test@127.0.0.1:1/deesse_api_integration_test"

const disposableDatabaseUrl = resolveApiTestDisposableDatabaseUrl(
  process.env.API_TEST_DATABASE_URL,
  process.env,
)

const databaseUrl = disposableDatabaseUrl ?? fallbackDatabaseUrl
process.env.DATABASE_URL = databaseUrl
process.env.TEST_DATABASE_URL = databaseUrl
process.env.BETTER_AUTH_SECRET ??=
  "unit-test-secret-which-is-long-enough"
process.env.CRON_SECRET ??=
  "integration-test-only-cleanup-secret-with-at-least-32-characters"
