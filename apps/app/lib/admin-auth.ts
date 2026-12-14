import "server-only"

import { headers } from "next/headers"
import { API_AUTH_PATH } from "@workspace/api/base-path"

import { APP_URL } from "@/lib/app-config"

const STAGING_APP_ORIGIN = "https://staging-app.deessejs.com"

type AdminSession = {
  session: { id: string }
  user: { id: string; email: string; role: string | null }
}

function isAdminSession(value: unknown): value is AdminSession {
  if (typeof value !== "object" || value === null) return false
  if (!("session" in value) || !("user" in value)) return false
  if (!isAdminSessionDetails(value.session) || !isAdminUser(value.user)) {
    return false
  }
  return true
}

function isAdminSessionDetails(value: unknown): value is { id: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string"
  )
}

function isAdminUser(
  value: unknown
): value is { id: string; email: string; role: string | null } {
  if (typeof value !== "object" || value === null) return false
  if (!("id" in value) || !("email" in value) || !("role" in value)) return false
  if (typeof value.id !== "string") return false
  if (typeof value.email !== "string") return false
  return typeof value.role === "string" || value.role === null
}

function normalizeHost(host: string | null): string | null {
  if (!host || /[/:@?#\\]/.test(host)) return null

  const normalizedHost = host.toLowerCase()
  try {
    const url = new URL(`https://${normalizedHost}`)
    return url.hostname === normalizedHost && url.pathname === "/"
      ? normalizedHost
      : null
  } catch {
    return null
  }
}

function resolvePreviewOrigin(requestHost: string | null): URL {
  // Vercel preview URLs can require deployment-protection access. Accept
  // the incoming host only when it exactly matches a Vercel-provided host
  // for this deployment, then construct the outbound origin from that
  // trusted value. Never use an unvalidated Host or x-forwarded-host.
  const isCanonicalStagingDeployment =
    process.env.VERCEL_ENV === "preview" &&
    process.env.VERCEL_GIT_COMMIT_REF === "staging"
  const allowedHosts = [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    ...(isCanonicalStagingDeployment ? [new URL(STAGING_APP_ORIGIN).host] : []),
  ]
    .filter((host): host is string => typeof host === "string")
    .map((host) => normalizeHost(host))
    .filter((host): host is string => host !== null)

  const normalizedRequestHost = normalizeHost(requestHost)
  const trustedHost = allowedHosts.find(
    (host) => host === normalizedRequestHost
  )

  if (!trustedHost) {
    throw new Error(
      "Cannot resolve a trusted DeesseJS app origin for this Vercel preview request. The Host header must exactly match VERCEL_URL or VERCEL_BRANCH_URL for this deployment, or the canonical staging host on the staging deployment."
    )
  }

  return new URL(`https://${trustedHost}`)
}

function getConfiguredPort(): number | null {
  // Next sets PORT to the bound port after selecting a retry port, then
  // exposes it to render workers. Do not infer this from the request Host.
  const configuredPort = Number(process.env.PORT)
  if (
    !Number.isInteger(configuredPort) ||
    configuredPort < 1 ||
    configuredPort > 65535
  ) {
    return null
  }

  return configuredPort
}

function resolveLocalOrigin(requestHost: string | null): URL {
  const configuredPort = getConfiguredPort()
  const errorMessage =
    "Cannot resolve a trusted DeesseJS local app origin. The Host header must match this Next.js server's loopback host and PORT."

  if (!requestHost || /[\\/@?#]/.test(requestHost) || configuredPort === null) {
    throw new Error(errorMessage)
  }

  let origin: URL
  try {
    origin = new URL(`http://${requestHost}`)
  } catch {
    throw new Error(errorMessage)
  }

  const requestPort = Number(origin.port || "80")
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname) ||
    requestPort !== configuredPort
  ) {
    throw new Error(errorMessage)
  }

  return origin
}

function resolveAppOrigin(requestHeaders: Headers): URL {
  switch (process.env.VERCEL_ENV) {
    case "preview":
      return resolvePreviewOrigin(requestHeaders.get("host"))
    case "production":
      return new URL(APP_URL)
    case "development":
      return resolveLocalOrigin(requestHeaders.get("host"))
    default:
      if (process.env.NODE_ENV !== "production") {
        return resolveLocalOrigin(requestHeaders.get("host"))
      }

      throw new Error(
        "Cannot resolve a trusted DeesseJS app origin in production because VERCEL_ENV is unset or unsupported."
      )
  }
}

export async function getServerSession(
  forwardedHeaders?: Headers,
): Promise<AdminSession | null> {
  const requestHeaders = forwardedHeaders ?? await headers()
  const origin = resolveAppOrigin(requestHeaders)
  const response = await fetch(
    new URL(`${API_AUTH_PATH}/get-session`, origin),
    {
      headers: { cookie: requestHeaders.get("cookie") ?? "" },
      cache: "no-store",
    }
  )

  if (!response.ok) {
    throw new Error(
      `The auth session endpoint returned HTTP ${response.status}.`
    )
  }

  const result: unknown = await response.json()

  return isAdminSession(result) ? result : null
}

/**
 * The product's global administrator policy: the exact role `admin`.
 * Multi-role values such as `user,admin` do not grant administration. The
 * Admin page, the Admin-only UI and the Blog API apply the same rule.
 */
export function isAdministrator(user: { role?: unknown }): boolean {
  return user.role === "admin"
}

/**
 * Read the current global administrator from the trusted server session.
 * Returns null for anonymous users and authenticated non-admins.
 */
export async function getCurrentAdmin(): Promise<{ userId: string } | null> {
  const currentUser = await getServerSession()

  if (!currentUser || !isAdministrator(currentUser.user)) return null

  return { userId: currentUser.user.id }
}
