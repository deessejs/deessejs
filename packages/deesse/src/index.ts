import { createDeesse, type ApiRouter, type BetterAuthInstance, type ComposedBetterAuthOptions, type DeesseInstance } from "deesse"
import { admin as deesseAdmin, type AdminPluginRegistration } from "deesse/plugins/admin"
import { databaseAdapter } from "./database.js"
import { authOptions } from "./auth/options.js"
import { API_PREFIX } from "./api-prefix.js"
import { serverEnv } from "@workspace/env/server"

const productPlugins: readonly [AdminPluginRegistration] = [deesseAdmin({ defaultRole: "user", adminRoles: ["admin"] })] as const

export const deesse: DeesseInstance<
  typeof databaseAdapter,
  BetterAuthInstance<ComposedBetterAuthOptions<typeof authOptions, typeof productPlugins>>,
  ApiRouter<Record<never, never>, typeof productPlugins>,
  typeof productPlugins
> = createDeesse({
  database: databaseAdapter,
  auth: authOptions,
  publicOrigin: serverEnv.API_BASE_URL,
  paths: { apiPrefix: API_PREFIX },
  plugins: productPlugins,
})
