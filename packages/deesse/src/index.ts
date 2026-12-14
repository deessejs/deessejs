import { createDeesse } from "deesse"
import { admin as deesseAdmin } from "deesse/plugins/admin"
import { organization } from "deesse/plugins/organization"
import { createOrganizationOptions } from "@/auth/organization/plugin.js"
import { stripe } from "@/auth/stripe/plugin.js"
import { createDatabaseAdapter } from "@/database.js"
import { createAuthOptions } from "@/auth/options.js"
import { API_PREFIX } from "@/api-prefix.js"
import { serverEnv } from "@workspace/env/server"

// The runtime reads the database and the environment when it is built, so it is
// built on first use. Importing this module performs no database or env work.
const buildDeesse = () => createDeesse({
  database: createDatabaseAdapter(),
  auth: createAuthOptions(),
  publicOrigin: serverEnv.API_BASE_URL,
  paths: { apiPrefix: API_PREFIX },
  plugins: [deesseAdmin({ defaultRole: "user", adminRoles: ["admin"] }), organization(createOrganizationOptions()), stripe],
})

type DeesseRuntime = ReturnType<typeof buildDeesse>
let runtime: DeesseRuntime | undefined

const getRuntime = (): DeesseRuntime => {
  runtime ??= buildDeesse()
  return runtime
}

export const deesse = {
  get auth() {
    return getRuntime().auth
  },
  get issuer() {
    return getRuntime().issuer
  },
  get paths() {
    return getRuntime().paths
  },
  mount: (...args: Parameters<DeesseRuntime["mount"]>) => getRuntime().mount(...args),
}
