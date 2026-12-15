import { createDeesse } from "deesse"
import { admin as deesseAdmin } from "deesse/plugins/admin"
import { organization } from "deesse/plugins/organization"
import { createOrganizationOptions } from "@/auth/organization/plugin.js"
import { stripe } from "@/auth/stripe/plugin.js"
import { createAuthOptions } from "@/auth/options.js"
import { API_PREFIX } from "@/api-prefix.js"
import { drizzleAdapter } from "@deessejs/drizzle-adapter"
import { db } from "@workspace/database"
import * as schema from "@workspace/database/schema"
import { apiBaseUrlSchema } from "@workspace/env/schema"

export const deesse = createDeesse({
  database: drizzleAdapter(db, { schema }),
  auth: createAuthOptions(),
  publicOrigin: apiBaseUrlSchema.parse(process.env.API_BASE_URL || undefined),
  paths: { apiPrefix: API_PREFIX },
  plugins: [deesseAdmin({ defaultRole: "user", adminRoles: ["admin"] }), organization(createOrganizationOptions()), stripe],
})
