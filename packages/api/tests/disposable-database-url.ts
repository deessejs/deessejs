type DisposableDatabaseEnvironment = Readonly<{
  API_TEST_DATABASE_DISPOSABLE?: string
  CI?: string
}>

/** Resolve only the explicitly opted-in CI service or named local fixture. */
export const resolveApiTestDisposableDatabaseUrl = (
  url: string | undefined,
  environment: DisposableDatabaseEnvironment,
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
