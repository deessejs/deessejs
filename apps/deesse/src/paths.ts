export const DEESSE_API_PREFIX = "/api"
export const DEESSE_AUTH_PATH = `${DEESSE_API_PREFIX}/auth`
export const DEESSE_RPC_PATH = `${DEESSE_API_PREFIX}/rpc`

export type DeessePaths = {
  readonly apiPrefix?: string
  readonly auth?: string
  readonly rpc?: string
}

export type ResolvedDeessePaths = {
  readonly apiPrefix: `/${string}`
  readonly auth: `/${string}`
  readonly rpc: `/${string}`
}

const pathSegmentCharacters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-"

export function pathFromBaseURL(baseURL: string): string | undefined {
  let pathname = new URL(baseURL).pathname
  while (pathname.length > 1 && pathname.endsWith("/")) pathname = pathname.slice(0, -1)
  return pathname === "/" ? undefined : pathname
}

function validatePath(name: string, path: string): `/${string}` {
  const segments = typeof path === "string" && path.startsWith("/") && !path.endsWith("/")
    ? path.slice(1).split("/")
    : []
  const valid = segments.length > 0 && segments.every((segment) => {
    if (segment.length === 0) return false
    for (let index = 0; index < segment.length; index += 1) {
      if (!pathSegmentCharacters.includes(segment[index] ?? "")) return false
    }
    return true
  })
  if (!valid) {
    throw new Error(`Invalid Deesse ${name} path: expected an absolute pathname without a trailing slash`)
  }
  return path as `/${string}`
}

export function resolveDeessePaths(paths: DeessePaths = {}): ResolvedDeessePaths {
  const apiPrefix = validatePath("API prefix", paths.apiPrefix ?? DEESSE_API_PREFIX)
  const resolved = {
    apiPrefix,
    auth: validatePath("auth", paths.auth ?? `${apiPrefix}/auth`),
    rpc: validatePath("RPC", paths.rpc ?? `${apiPrefix}/rpc`),
  }
  if (resolved.auth === resolved.rpc || resolved.auth.startsWith(`${resolved.rpc}/`) || resolved.rpc.startsWith(`${resolved.auth}/`)) {
    throw new Error("Deesse auth and RPC paths must not overlap")
  }
  return resolved
}

/** Resolve the stable public issuer from trusted configuration, never request headers. */
export function resolveDeesseIssuer(publicOrigin: string, authPath: string): string {
  const origin = new URL(publicOrigin)
  const isHttpOrigin = origin.protocol === "http:" || origin.protocol === "https:"
  if (!isHttpOrigin) {
    throw new Error("Deesse public origin must use HTTP or HTTPS")
  }
  const hasCredentials = Boolean(origin.username || origin.password)
  const hasQueryOrFragment = Boolean(origin.search || origin.hash)
  if (hasCredentials || origin.pathname !== "/" || hasQueryOrFragment) {
    throw new Error("Deesse public origin must be an origin without credentials, path, query, or fragment")
  }
  const path = validatePath("auth", authPath)
  return new URL(path, origin.origin).toString()
}
