export const DEESSE_AUTH_PATH = "/api/auth"
export const DEESSE_RPC_PATH = "/api/rpc"

export type DeessePaths = {
  readonly auth?: string
  readonly rpc?: string
}

export type ResolvedDeessePaths = {
  readonly auth: `/${string}`
  readonly rpc: `/${string}`
}

export function pathFromBaseURL(baseURL: string): string | undefined {
  const pathname = new URL(baseURL).pathname.replace(/\/+$/, "")
  return pathname || undefined
}

function validatePath(name: string, path: string): `/${string}` {
  const segments = typeof path === "string" && path.startsWith("/") && !path.endsWith("/")
    ? path.slice(1).split("/")
    : []
  const valid = segments.length > 0 && segments.every((segment) => {
    if (segment.length === 0) return false
    for (let index = 0; index < segment.length; index += 1) {
      const code = segment.charCodeAt(index)
      const alphanumeric = (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122)
      if (!alphanumeric && code !== 45 && code !== 95) return false
    }
    return true
  })
  if (!valid) {
    throw new Error(`Invalid Deesse ${name} path: expected an absolute pathname without a trailing slash`)
  }
  return path as `/${string}`
}

export function resolveDeessePaths(paths: DeessePaths = {}): ResolvedDeessePaths {
  const resolved = {
    auth: validatePath("auth", paths.auth ?? DEESSE_AUTH_PATH),
    rpc: validatePath("RPC", paths.rpc ?? DEESSE_RPC_PATH),
  }
  if (resolved.auth === resolved.rpc || resolved.auth.startsWith(`${resolved.rpc}/`) || resolved.rpc.startsWith(`${resolved.auth}/`)) {
    throw new Error("Deesse auth and RPC paths must not overlap")
  }
  return resolved
}
