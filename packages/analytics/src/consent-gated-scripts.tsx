"use client"

import { useEffect, type ComponentProps } from "react"
import { usePathname } from "next/navigation"
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/react"
import { clientEnv } from "@workspace/env/client"
import {
  rehydrateCookieConsent,
  useCookieConsentStore,
} from "@workspace/cookies"

import {
  sanitizeAnalyticsEvent,
  sanitizePath,
  sanitizeSpeedInsightsEvent,
} from "./sanitize.js"

type SpeedInsightsBeforeSend = NonNullable<
  ComponentProps<typeof SpeedInsights>["beforeSend"]
>
type SpeedInsightsEvent = Parameters<SpeedInsightsBeforeSend>[0]

export function ConsentGatedVercelScripts({
  isProductApp,
}: {
  isProductApp: boolean
}) {
  const hasHydrated = useCookieConsentStore((state) => state.hasHydrated)
  const analyticsAllowed = useCookieConsentStore((state) => state.consent.analytics)
  const pathname = usePathname()

  useEffect(() => {
    rehydrateCookieConsent()
  }, [])

  if (
    !hasHydrated ||
    !analyticsAllowed ||
    clientEnv.NEXT_PUBLIC_ANALYTICS_PROVIDER !== "vercel"
  ) {
    return null
  }

  const safePath = sanitizePath(pathname ?? "/", isProductApp)
  return (
    <>
      <Analytics
        {...(clientEnv.NEXT_PUBLIC_VERCEL_ANALYTICS_DSN
          ? { dsn: clientEnv.NEXT_PUBLIC_VERCEL_ANALYTICS_DSN }
          : {})}
        beforeSend={(event: BeforeSendEvent) =>
          sanitizeAnalyticsEvent(event, isProductApp)
        }
      />
      {safePath ? (
        <SpeedInsights
          framework="next"
          route={safePath}
          beforeSend={(event: SpeedInsightsEvent) =>
            sanitizeSpeedInsightsEvent(event, isProductApp)
          }
        />
      ) : null}
    </>
  )
}
