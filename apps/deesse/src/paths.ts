export const DEESSE_AUTH_PATH = "/api/auth"
export const DEESSE_RPC_PATH = "/api/rpc"

export type DeessePaths = {
  readonly auth?: string
  readonly rpc?: string
}

export type ResolvedDeessePaths = {
  readonly auth: string
  readonly rpc: string
}

export function resolveDeessePaths(paths: DeessePaths = {}): ResolvedDeessePaths {
  const resolved = {
    auth: paths.auth ?? DEESSE_AUTH_PATH,
    rpc: paths.rpc ?? DEESSE_RPC_PATH,
  }
  for (const [name, path] of Object.entries(resolved)) {
    if (!/^\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/.test(path)) {
      throw new Error(`Invalid Deesse ${name} path: expected an absolute pathname without a trailing slash`)
    }
  }
  if (resolved.auth === resolved.rpc || resolved.auth.startsWith(`${resolved.rpc}/`) || resolved.rpc.startsWith(`${resolved.auth}/`)) {
    throw new Error("Deesse auth and RPC paths must not overlap")
  }
  return resolved
}
