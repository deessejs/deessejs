import { createDeesse } from "deesse"
import { admin as deesseAdmin } from "deesse/plugins/admin"
import { databaseAdapter } from "./database.js"
import { authConfig } from "./auth/config.js"
import { authPluginOptions } from "./auth/plugin-options.js"
import { authPlugins } from "./auth/plugins.js"
import { AUTH_BASE_PATH } from "./auth/issuer.js"

export const deesse = createDeesse({
  database: databaseAdapter,
  auth: { ...authConfig, ...authPluginOptions, plugins: authPlugins },
  paths: { auth: AUTH_BASE_PATH },
  plugins: [deesseAdmin({ defaultRole: "user", adminRoles: ["admin"] })],
})

export const auth = deesse.auth
export { AUTH_ISSUER } from "./auth/issuer.js"
export type { Session, User } from "./auth/types.js"
