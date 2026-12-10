import { createDeesse } from "deesse"
import { admin as deesseAdmin } from "deesse/plugins/admin"
import { authDatabase } from "./auth/database.js"
import { authConfig } from "./auth/config.js"
import { nativeAuthPluginsAfter, nativeAuthPluginsBefore } from "./auth/plugins.js"
import { AUTH_BASE_PATH } from "./auth/issuer.js"

export const deesse = createDeesse({
  database: authDatabase,
  auth: { ...authConfig, plugins: [...nativeAuthPluginsBefore] },
  authPluginsAfter: nativeAuthPluginsAfter,
  paths: { auth: AUTH_BASE_PATH },
  plugins: [deesseAdmin({ defaultRole: "user", adminRoles: ["admin"], pages: [] })],
})

export const auth = deesse.auth
export { AUTH_ISSUER } from "./auth/issuer.js"
export type { Session, User } from "./auth/types.js"
