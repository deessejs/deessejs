import type { DeesseBetterAuthOptions } from "deesse"
import { createAuthConfig } from "./config.js"
import { createAuthPluginOptions } from "./plugin-options.js"

export const createAuthOptions = () => ({
  ...createAuthConfig(),
  ...createAuthPluginOptions(),
  nextCookies: true,
} satisfies DeesseBetterAuthOptions)
