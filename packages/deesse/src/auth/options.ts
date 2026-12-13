import type { DeesseBetterAuthOptions } from "deesse"
import { authConfig } from "./config.js"
import { authPluginOptions } from "./plugin-options.js"

export const authOptions = {
  ...authConfig,
  ...authPluginOptions,
  nextCookies: true,
} satisfies DeesseBetterAuthOptions
