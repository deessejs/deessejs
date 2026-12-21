"use client"

import type { ReactNode } from "react"
import {
  QueryClient,
  QueryClientProvider as TanstackQueryClientProvider,
} from "@tanstack/react-query"
import { ThemeProvider } from "@/components/providers/theme-provider"
import { TooltipProvider } from "@workspace/ui/components/tooltip"
import { AnalyticsConsent } from "@workspace/analytics"

/**
 * Root provider stack for `apps/app`.
 *
 * The query client is shared across browser route changes. Each server
 * render gets its own client so request state cannot leak across renders.
 */
function makeQueryClient() {
  return new QueryClient()
}

let browserQueryClient: QueryClient | undefined

function getQueryClient() {
  if (typeof window === "undefined") return makeQueryClient()
  if (!browserQueryClient) browserQueryClient = makeQueryClient()
  return browserQueryClient
}

export function AppProviders({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient()
  return (
    <TanstackQueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          {children}
          <AnalyticsConsent isProductApp showPreferences />
        </TooltipProvider>
      </ThemeProvider>
    </TanstackQueryClientProvider>
  )
}
