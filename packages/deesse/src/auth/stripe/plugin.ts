import type { BetterAuthPlugin } from "better-auth"
import { getStripePlugin } from "@/auth/config.js"

function serverPlugins<const TPlugins extends readonly BetterAuthPlugin[]>(...plugins: TPlugins): TPlugins {
  return plugins
}

/**
 * Stripe billing enters the Deesse plugin list. It contributes no Better Auth
 * plugin when Stripe is not configured, so the environment gate is unchanged.
 */
export const stripe = {
  id: "stripe" as const,
  definition: {
    id: "stripe" as const,
    handler: () => {
      const stripePlugin = getStripePlugin()
      return { auth: { serverPlugins: stripePlugin ? serverPlugins(stripePlugin) : serverPlugins() } }
    },
  },
}
