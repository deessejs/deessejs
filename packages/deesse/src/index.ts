import { createDeesse } from "deesse"
import { admin as deesseAdmin } from "deesse/plugins/admin"
import { databaseAdapter } from "./database.js"
import { authConfig } from "./auth/config.js"
import { authPluginOptions } from "./auth/plugin-options.js"
import { authPlugins } from "./auth/plugins.js"
import { API_PREFIX } from "./api-prefix.js"
import { serverEnv } from "@workspace/env/server"

export const deesse = createDeesse({
  database: databaseAdapter,
  auth: { ...authConfig, ...authPluginOptions, plugins: [...authPlugins] },
  publicOrigin: serverEnv.API_BASE_URL,
  paths: { apiPrefix: API_PREFIX },
  plugins: [deesseAdmin({ defaultRole: "user", adminRoles: ["admin"] })],
})
