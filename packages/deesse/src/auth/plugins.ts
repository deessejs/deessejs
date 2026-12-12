import { nextCookies } from "better-auth/next-js"
import type { BetterAuthPlugin } from "better-auth"
import { organizationPlugin } from "./organization/plugin.js"
import { stripePlugin } from "./config.js"

function nativeAuthPlugins<const TPlugins extends readonly BetterAuthPlugin[]>(...plugins: TPlugins): [...TPlugins] {
  return [...plugins]
}

/** Native Better Auth extensions, with the Next integration deliberately last for this Next product. */
export const authPlugins = stripePlugin
  ? nativeAuthPlugins(organizationPlugin, stripePlugin, nextCookies())
  : nativeAuthPlugins(organizationPlugin, nextCookies())
