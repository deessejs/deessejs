import { stripePlugin } from "../config.js"

/**
 * Stripe billing enters the Deesse plugin list. It contributes no Better Auth
 * plugin when Stripe is not configured, so the environment gate is unchanged.
 */
export const stripe = {
  id: "stripe" as const,
  definition: {
    id: "stripe" as const,
    handler: () => ({ auth: { serverPlugins: stripePlugin ? [stripePlugin] : [] } }),
  },
}
