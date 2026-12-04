"use client"

import { track } from "@vercel/analytics"
import { clientEnv } from "@workspace/env/client"
import {
  CookieConsent,
  CookiePreferencesButton,
  useCookieConsentStore,
} from "@workspace/cookies"

import { ConsentGatedVercelScripts } from "./consent-gated-scripts.js"
import {
  type AnalyticsProperties,
  sanitizeEventProperties,
} from "./sanitize.js"

/**
 * Provider-agnostic event API. Vercel Web Analytics currently supports
 * custom capture; page views are automatic and identify/reset intentionally
 * remain no-ops to avoid sending user identifiers.
 */
export const analytics = {
  capture(name: string, properties?: AnalyticsProperties) {
    if (
      clientEnv.NEXT_PUBLIC_ANALYTICS_PROVIDER !== "vercel" ||
      !useCookieConsentStore.getState().consent.analytics
    ) {
      return
    }

    try {
      void Promise.resolve(track(name, sanitizeEventProperties(properties))).catch(
        () => undefined,
      )
    } catch {
      // Analytics is best-effort and must never affect the application.
    }
  },
  identify(_userId: string, _traits?: AnalyticsProperties) {},
  page(_path?: string) {},
  reset() {},
}

export function AnalyticsConsent({
  isProductApp = false,
  showPreferences = false,
  preferencesPlacement = "left",
  showPreferencesAfterDecision = false,
}: {
  isProductApp?: boolean
  showPreferences?: boolean
  preferencesPlacement?: "left" | "right"
  showPreferencesAfterDecision?: boolean
}) {
  const hasDecided = useCookieConsentStore((state) => state.hasDecided)
  const hasHydrated = useCookieConsentStore((state) => state.hasHydrated)
  const showPreferencesControl =
    showPreferences &&
    (!showPreferencesAfterDecision || (hasHydrated && hasDecided))

  return (
    <>
      <ConsentGatedVercelScripts isProductApp={isProductApp} />
      <CookieConsent />
      {showPreferencesControl ? (
        <div
          className={`fixed bottom-4 ${preferencesPlacement === "right" ? "right-4" : "left-4"} z-40 rounded-md border bg-background/90 px-3 py-2 shadow-sm`}
        >
          <CookiePreferencesButton />
        </div>
      ) : null}
    </>
  )
}
