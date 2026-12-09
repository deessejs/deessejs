import { auth } from "@workspace/auth"
import { db } from "@workspace/database"
import { serverEnv } from "@workspace/env/server"
import { API_AUTH_PATH, API_RPC_PATH, api as productApi } from "@workspace/api"
import { isHostAllowed } from "@workspace/auth/host-allowlist"
import { drizzleAdapter } from "@deessejs/drizzle-adapter"
import { createDeesse } from "deesse"
import { Hono, type Context } from "hono"
import { cors } from "hono/cors"
import { logger as honoLogger } from "hono/logger"
import { secureHeaders } from "hono/secure-headers"
import { onError as onApiError, requestId, type ApiEnv } from "@workspace/api/http"

const deesse = createDeesse({
  database: drizzleAdapter(db),
  auth: { ...auth.options, plugins: [] },
  authInstance: auth,
  paths: { auth: API_AUTH_PATH, rpc: API_RPC_PATH },
})

if (deesse.auth !== auth) {
  throw new Error("Deesse must reuse the configured product Better Auth instance")
}

const api = new Hono<ApiEnv>()
api.onError(onApiError)
api.use("*", requestId())
api.use("*", secureHeaders())
const devAgentWorktreeId = process.env.DEV_AGENT_WORKTREE_ID
if (process.env.NODE_ENV === "development" && devAgentWorktreeId) {
  api.use("*", (context, next) => {
    context.header("X-Deesse-Worktree", devAgentWorktreeId)
    return next()
  })
}
api.use("*", cors({
  origin: (origin) => {
    if (!origin) return origin
    try {
      if (isHostAllowed(new URL(origin).host)) return origin
    } catch {
      // Ignore malformed origins.
    }
    return serverEnv.ALLOWED_ORIGINS.includes(origin) ? origin : null
  },
  credentials: true,
}))
api.use("*", honoLogger())

const forwardToProductApi = (context: Context<ApiEnv>) => {
  const headers = new Headers(context.req.raw.headers)
  headers.set("X-Request-Id", context.get("requestId"))
  const request = new Request(context.req.raw, { headers })
  return productApi.fetch(request, context.env)
}

deesse.mount(api, { rpcHandler: forwardToProductApi })
api.all("*", forwardToProductApi)

export { api }
