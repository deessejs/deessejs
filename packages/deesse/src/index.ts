import { createDeesse } from "deesse"
import { admin as deesseAdmin } from "deesse/plugins/admin"
import { organization } from "deesse/plugins/organization"
import { createOrganizationOptions } from "./auth/organization/plugin.js"
import { stripe } from "./auth/stripe/plugin.js"
import { createAuthOptions } from "./auth/options.js"
import { API_PREFIX } from "./api-prefix.js"
import { drizzleAdapter } from "@deessejs/drizzle-adapter"
import { db } from "@workspace/database"
import * as schema from "@workspace/database/schema"

// Reads the validated environment when it runs, so it is called only from
// getDeesse. Importing this module reads no environment.
const buildDeesse = () =>
  createDeesse({
    database: drizzleAdapter(db, { schema }),
    auth: createAuthOptions(),
    paths: { apiPrefix: API_PREFIX },
    plugins: [deesseAdmin({ defaultRole: "user", adminRoles: ["admin"] }), organization(createOrganizationOptions()), stripe],
  })

type Deesse = ReturnType<typeof buildDeesse>
let instance: Deesse | undefined

export const getDeesse = (): Deesse => {
  instance ??= buildDeesse()
  return instance
}
