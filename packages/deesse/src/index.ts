import { createDeesse } from "deesse"
import { admin as deesseAdmin } from "deesse/plugins/admin"
import { databaseAdapter } from "./database.js"
import { authOptions } from "./auth/options.js"
import { API_PREFIX } from "./api-prefix.js"
import { serverEnv } from "@workspace/env/server"

const productPlugins = [deesseAdmin({ defaultRole: "user", adminRoles: ["admin"] })] as const

export const deesse = createDeesse<
  typeof databaseAdapter,
  typeof authOptions,
  Record<never, never>,
  typeof productPlugins
>({
  database: databaseAdapter,
  auth: authOptions,
  publicOrigin: serverEnv.API_BASE_URL,
  paths: { apiPrefix: API_PREFIX },
  plugins: productPlugins,
})
