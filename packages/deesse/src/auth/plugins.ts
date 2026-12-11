import { nextCookies } from "better-auth/next-js"
import type { BetterAuthPlugin } from "better-auth"
import { organizationPlugin } from "./organization/plugin.js"
import { stripePlugin } from "./config.js"

/** Native Better Auth extensions, with the Next integration deliberately last for this Next product. */
export const authPlugins = [
  organizationPlugin,
  ...(stripePlugin ? [stripePlugin] : []),
  nextCookies(),
] as const satisfies readonly BetterAuthPlugin[]
