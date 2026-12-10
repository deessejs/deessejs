import { Hono } from "hono"
import { createCoreClient } from "@workspace/core/client"
import { API_BASE_PATH, API_RPC_PATH } from "./constants/base-path.js"
import {
  onError as onApiError,
  session,
  type ApiEnv,
  mountHttp,
  mountRpc,
} from "./http/index.js"
import { appRouter, type AppRouter } from "./orpc/index.js"

const api = new Hono<ApiEnv>().basePath(API_BASE_PATH)
const core = createCoreClient()

api.onError(onApiError)
api.use("*", async (c, next) => {
  const requestId = c.req.header("X-Request-Id")
  if (requestId) c.set("requestId", requestId)
  await next()
})

// Resolve the caller only for routes that consume session context.
api.use("/rpc/*", session())
api.use("/github-app/*", session())
api.use("/images/*", session())

mountHttp(api, core)
mountRpc(api, core)

api.notFound((c) => {
  const body: {
    defined: false
    code: "NOT_FOUND"
    message: string
    requestId?: string
  } = {
    defined: false,
    code: "NOT_FOUND",
    message: "Route not found",
  }
  const requestId = c.get("requestId")
  if (requestId !== undefined) body.requestId = requestId
  return c.json(body, 404)
})

export { api, appRouter, type AppRouter }
export { API_RPC_PATH, API_BASE_PATH }
export { API_AUTH_PATH } from "./constants/base-path.js"
