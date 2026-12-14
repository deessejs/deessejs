import { createDeesse } from "deesse"
import { admin as deesseAdmin } from "deesse/plugins/admin"
import { organization } from "deesse/plugins/organization"
import { createOrganizationOptions } from "./auth/organization/plugin.js"
import { stripe } from "./auth/stripe/plugin.js"
import { createDatabaseAdapter } from "./database.js"
import { createAuthOptions } from "./auth/options.js"
import { API_PREFIX } from "./api-prefix.js"
import { serverEnv } from "@workspace/env/server"

// The framework defers this object configuration until its first property is
// used. Imports stay safe for Next.js builds, and requests keep one runtime.
export const deesse = createDeesse({
  get database() {
    return createDatabaseAdapter()
  },
  get auth() {
    return createAuthOptions()
  },
  get publicOrigin() {
    return serverEnv.API_BASE_URL
  },
  paths: { apiPrefix: API_PREFIX },
  get plugins() {
    return [deesseAdmin({ defaultRole: "user", adminRoles: ["admin"] }), organization(createOrganizationOptions()), stripe] as const
  },
})
