import { getDeesse } from "@workspace/deesse"
import { serverEnv } from "@workspace/env/server"
import { api as productApi } from "./index.js"
import { isHostAllowed } from "@workspace/deesse/auth/host-allowlist"
import { Hono, type Context } from "hono"
import { cors } from "hono/cors"
import { logger as honoLogger } from "hono/logger"
import { secureHeaders } from "hono/secure-headers"
import { onError as onApiError, requestId, type ApiEnv } from "./http/index.js"

const forwardToProductApi = (context: Context<ApiEnv>) => {
  const headers = new Headers(context.req.raw.headers)
  headers.set("X-Request-Id", context.get("requestId"))
  const request = new Request(context.req.raw, { headers })
  return productApi.fetch(request, context.env)
}

// The host reads the environment and mounts the Deesse runtime, which reads
// the database. It is built on the first request, so importing this module
// performs no database or env work.
const buildApiHost = () => {
  const apiHost = new Hono<ApiEnv>()
  apiHost.onError(onApiError)
  apiHost.use("*", requestId())
  apiHost.use("*", secureHeaders())
  const devAgentWorktreeId = process.env.DEV_AGENT_WORKTREE_ID
  if (process.env.NODE_ENV === "development" && devAgentWorktreeId) {
    apiHost.use("*", (context, next) => {
      context.header("X-Deesse-Worktree", devAgentWorktreeId)
      return next()
    })
  }
  apiHost.use("*", cors({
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
  apiHost.use("*", honoLogger())

  getDeesse().mount(apiHost, {
    rpcHandler: forwardToProductApi,
  })
  apiHost.all("*", forwardToProductApi)

  return apiHost
}

type ApiHost = ReturnType<typeof buildApiHost>
let apiHostInstance: ApiHost | undefined

const getApiHost = (): ApiHost => {
  apiHostInstance ??= buildApiHost()
  return apiHostInstance
}

const apiHost = {
  fetch: (...args: Parameters<ApiHost["fetch"]>) => getApiHost().fetch(...args),
  request: (...args: Parameters<ApiHost["request"]>) => getApiHost().request(...args),
}

export { apiHost }
