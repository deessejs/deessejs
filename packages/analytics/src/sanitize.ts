import type { BeforeSendEvent } from "@vercel/analytics/next"
import { useCookieConsentStore } from "@workspace/cookies"

const STATIC_APP_ROUTES = new Set([
  "account",
  "admin",
  "api",
  "cookies",
  "device",
  "forgot-password",
  "home",
  "login",
  "no-organization",
  "reset-password",
  "signup",
  "verify-email",
])

export type AnalyticsPropertyValue = string | number | boolean
export type AnalyticsProperties = Record<string, AnalyticsPropertyValue>

export function sanitizePath(pathname: string, isProductApp: boolean) {
  const path = pathname.split(/[?#]/, 1)[0] || "/"
  if (isProductApp && (path === "/device" || path === "/device/")) return null

  const segments = path.split("/")
  const firstSegment = segments[1]
  if (
    isProductApp &&
    firstSegment &&
    !STATIC_APP_ROUTES.has(firstSegment) &&
    segments.length > 1
  ) {
    segments[1] = "[organization_slug]"
  }

  return segments.join("/") || "/"
}

export function sanitizeAnalyticsEvent(
  event: BeforeSendEvent,
  isProductApp: boolean,
): BeforeSendEvent | null {
  if (!useCookieConsentStore.getState().consent.analytics) return null

  try {
    const url = new URL(event.url, window.location.origin)
    const pathname = sanitizePath(url.pathname, isProductApp)
    if (!pathname) return null
    url.pathname = pathname
    url.search = ""
    url.hash = ""
    return { ...event, url: url.toString() }
  } catch {
    return null
  }
}

export function sanitizeSpeedInsightsEvent<TEvent extends { url: string; route?: string }>(
  event: TEvent,
  isProductApp: boolean,
): (TEvent & { url: string; route: string }) | null {
  if (!useCookieConsentStore.getState().consent.analytics) return null

  try {
    const url = new URL(event.url, window.location.origin)
    const pathname = sanitizePath(url.pathname, isProductApp)
    if (!pathname) return null
    url.pathname = pathname
    url.search = ""
    url.hash = ""
    const route = event.route ? sanitizePath(event.route, isProductApp) : pathname
    if (!route) return null
    return { ...event, url: url.toString(), route }
  } catch {
    return null
  }
}

export function sanitizeEventProperties(
  properties: AnalyticsProperties = {},
) {
  return Object.fromEntries(
    Object.entries(properties).filter(
      ([key]) => !/(email|user|organization|token|code|session|identity)/i.test(key),
    ),
  )
}
