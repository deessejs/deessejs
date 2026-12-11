import type { DeesseBetterAuthOptions } from "deesse"
import { authConfig } from "./config.js"
import { authPluginOptions } from "./plugin-options.js"
import { authPlugins } from "./plugins.js"

export const authOptions = {
  ...authConfig,
  ...authPluginOptions,
  plugins: authPlugins,
} satisfies DeesseBetterAuthOptions
