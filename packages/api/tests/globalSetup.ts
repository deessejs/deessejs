/**
 * Vitest global setup for the API integration suite.
 *
 * Runs once before workers start. Exposes two readiness flags,
 * `postgres:ready` and `github:ready`, via `project.provide(...)`.
 * Tests read them via `inject('...')` and skip loudly when false.
 *
 * Per the api CI integration tests (round 4: warm the pool):
 *   - The Postgres check is a real `SELECT 1` against the CI
 *     Postgres service, not `pg_isready`. `pg_isready` only
 *     checks TCP reachability and skips auth, TLS, and
 *     protocol-version failures. A real query catches the
 *     modes that the readiness route
 *     (`packages/api/src/http/routes/http.ts:47-54`) actually
 *     exercises.
 *   - The query runs through the same postgres client config
 *     the app uses (`prepare: false, max: 10, idle_timeout: 60`),
 *     so a successful query proves the pool can be created
 *     end-to-end. The pool itself is closed before the test
 *     workers start. The app's `db` proxy creates its own
 *     pool on first access; we just want to confirm the
 *     connection works.
 *
 * GitHub readiness is a diagnostic probe:
 *   - The GitHub check probes `GET https://api.github.com/rate_limit`
 *     with the optional `GITHUB_TOKEN` from the test environment and
 *     logs the remaining core quota. No current test gates on
 *     `github:ready`; template procedures acquire GitHub data on
 *     demand and do not use this probe as a readiness guarantee.
 *   - The probe costs one GitHub request per API test setup.
 *
 * Postgres-gated tests skip loudly when the database check fails.
 * GitHub probe status is diagnostic only and does not skip tests.
 *
 * The setup is registered only for the integration project in
 * `packages/api/vitest.config.ts`.
 */
import postgres from "postgres"

const DEFAULT_TIMEOUT_MS = 5_000
const GITHUB_PROBE_TIMEOUT_MS = 3_000
const GITHUB_RATE_LIMIT_THRESHOLD = 20
const GITHUB_API = "https://api.github.com"

export const resolveDisposableDatabaseUrl = (): string | undefined => {
  if (process.env.API_TEST_DATABASE_DISPOSABLE !== "true") return undefined
  const url = process.env.API_TEST_DATABASE_URL
  if (!url) return undefined
  try {
    const parsedUrl = new URL(url)
    const isLoopback =
      parsedUrl.hostname === "localhost" || parsedUrl.hostname === "127.0.0.1"
    const isCiService = process.env.CI === "true"
    const isNamedLocalFixture = parsedUrl.pathname.startsWith("/deesse_pr724_")
    return isLoopback && (isCiService || isNamedLocalFixture) ? url : undefined
  } catch {
    return undefined
  }
}

const checkPostgres = async (url: string): Promise<boolean> => {
  const pool = postgres(url, {
    prepare: false,
    max: 10,
    idle_timeout: 60,
    max_lifetime: 60 * 30,
    connection_timeout: 5,
  })
  try {
    await Promise.race([
      pool`SELECT 1`,
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error("postgres:ready timeout")),
          DEFAULT_TIMEOUT_MS,
        ),
      ),
    ])
    return true
  } catch {
    return false
  } finally {
    await pool.end().catch(() => {
      // The pool may already be closed or never opened. Swallow.
    })
  }
}

type GithubCheck = { ready: boolean; remaining?: number; limit?: number }

const checkGithub = async (token: string | undefined): Promise<GithubCheck> => {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "deessejs-api-tests",
  }
  if (token) headers.Authorization = `Bearer ${token}`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), GITHUB_PROBE_TIMEOUT_MS)
  try {
    const response = await fetch(`${GITHUB_API}/rate_limit`, {
      headers,
      signal: controller.signal,
    })
    if (!response.ok) return { ready: false }
    const payload = (await response.json()) as {
      resources?: { core?: { remaining?: number; limit?: number } }
    }
    const remaining = payload.resources?.core?.remaining
    const limit = payload.resources?.core?.limit
    if (typeof remaining !== "number") return { ready: false }
    return {
      ready: remaining >= GITHUB_RATE_LIMIT_THRESHOLD,
      remaining,
      limit,
    }
  } catch {
    return { ready: false }
  } finally {
    clearTimeout(timer)
  }
}

export const setup = async (project: {
  provide: (key: string, value: unknown) => void
}): Promise<void> => {
  const databaseUrl = resolveDisposableDatabaseUrl()
  const postgresReady = databaseUrl ? await checkPostgres(databaseUrl) : false
  console.warn(databaseUrl
    ? `[api-tests] postgres:ready=${postgresReady} (url=${redact(databaseUrl)})`
    : "[api-tests] postgres:ready=false (probe disabled: explicit disposable loopback URL required)",
  )
  project.provide("postgres:ready", postgresReady)

  const githubCheck = await checkGithub(process.env.GITHUB_TOKEN)
  const tokenState = process.env.GITHUB_TOKEN ? "with-token" : "anonymous"
  console.warn(
    `[api-tests] github:ready=${githubCheck.ready} ` +
      `(remaining=${githubCheck.remaining ?? "?"}/${githubCheck.limit ?? "?"}, ${tokenState})`,
  )
  project.provide("github:ready", githubCheck.ready)
}

/**
 * Strip the user:password segment from a Postgres URL before
 * logging it. The CI job sets the real password; we don't want
 * it in stdout.
 */
const redact = (url: string): string => {
  try {
    const u = new URL(url)
    if (u.password) u.password = "***"
    return u.toString()
  } catch {
    return "<unparseable url>"
  }
}
