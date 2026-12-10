import type { BetterAuthPlugin } from "better-auth"
import { organizationPlugin } from "./organization/plugin.js"
import { stripePlugin } from "./config.js"

/** Native Better Auth extensions composed after the framework-owned capabilities. */
export const authPlugins: BetterAuthPlugin[] = [
  organizationPlugin,
  ...(stripePlugin ? [stripePlugin] : []),
]
