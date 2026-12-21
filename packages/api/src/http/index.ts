// Public surface of the http layer. Importers should use this file
// rather than reaching into sub-dirs. The http/ sub-dirs are
// internal organisation; the contracts are the env, the mount
// factories, and the oRPC bridge helper.
export type { ApiEnv } from "@/http/env.js"
export { onError } from "@/http/middleware/error-handler.js"
export { etag } from "@/http/middleware/etag.js"
export { rateLimit } from "@/http/middleware/rate-limit.js"
export { requestId, REQUEST_ID_HEADER } from "@/http/middleware/request-id.js"
export { session } from "@/http/middleware/session.js"
export { mountHttp } from "@/http/routes/http.js"
export { mountRpc } from "@/http/mount-rpc.js"
export { wrapForOrpc } from "@/http/hono-adapter.js"
