import { API_AUTH_PATH } from "../constants/base-path.js"

/**
 * Read the caller's Better Auth session from the API auth mount, forwarding
 * the caller's cookie header. The request is never cached, so a stale session
 * cannot turn a server-side gate into a stale decision.
 */
export function fetchAuthSession(origin: URL | string, cookie: string): Promise<Response> {
  return globalThis.fetch(new URL(`${API_AUTH_PATH}/get-session`, origin), {
    headers: { cookie },
    cache: "no-store",
  })
}
