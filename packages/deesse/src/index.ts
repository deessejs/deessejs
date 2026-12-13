import { createDeesse } from "deesse"
import { admin as deesseAdmin } from "deesse/plugins/admin"
import { organization } from "deesse/plugins/organization"
import { createOrganizationOptions } from "./auth/organization/plugin.js"
import { stripe } from "./auth/stripe/plugin.js"
import { databaseAdapter } from "./database.js"
import { authOptions } from "./auth/options.js"
import { API_PREFIX } from "./api-prefix.js"
import { serverEnv } from "@workspace/env/server"

export const deesse = createDeesse({
  database: databaseAdapter,
  auth: authOptions,
  publicOrigin: serverEnv.API_BASE_URL,
  paths: { apiPrefix: API_PREFIX },
  plugins: [deesseAdmin({ defaultRole: "user", adminRoles: ["admin"] }), organization(createOrganizationOptions()), stripe],
})
