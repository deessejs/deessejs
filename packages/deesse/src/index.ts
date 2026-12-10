import { createDeesseNext } from "deesse/next"
import { authDatabase } from "./auth/database.js"
import { authConfig } from "./auth/config.js"
import { authCapabilities } from "./auth/capabilities.js"
import { authPlugins } from "./auth/plugins.js"
import { AUTH_BASE_PATH } from "./auth/issuer.js"

export const deesse = createDeesseNext({
  database: authDatabase,
  auth: { ...authConfig, capabilities: authCapabilities, plugins: authPlugins },
  paths: { auth: AUTH_BASE_PATH },
})

export const auth = deesse.auth
export { AUTH_ISSUER } from "./auth/issuer.js"
export type { Session, User } from "./auth/types.js"
