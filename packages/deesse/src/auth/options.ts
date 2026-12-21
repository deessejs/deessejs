import type { DeesseBetterAuthOptions } from "deesse"
import { createAuthConfig } from "@/auth/config.js"
import { createAuthPluginOptions } from "@/auth/plugin-options.js"

export const createAuthOptions = () => ({
  ...createAuthConfig(),
  ...createAuthPluginOptions(),
  nextCookies: true,
} satisfies DeesseBetterAuthOptions)
