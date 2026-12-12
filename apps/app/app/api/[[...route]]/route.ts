import { toNextJsHandler } from "deesse/next"
import { getApiRequestPath } from "@/lib/api-route-path"

// The server composition reads DATABASE_URL when its module is loaded.
// force-dynamic keeps that work out of build-time page-data collection.
//
// Caveat (Next.js ≥14.2.0): this directive does NOT disable the Data Cache
// for fetch() calls, use `cache: 'no-store'` or wrap in `use cache` if a
// procedure inside this route uses fetch() and must always refetch.
//
// Caveat (Next.js ≥16 with cacheComponents): this directive is REMOVED when
// cacheComponents: true. The replacement is implicit dynamic rendering plus
// an explicit <Suspense> boundary (or `use cache`) around runtime access.
// Track for removal as part of cacheComponents migration.
export const dynamic = "force-dynamic"

// Catch-all to the first-party Hono host through Deesse's public Next bridge.
// The host keeps product routes and middleware in packages/api while Deesse
// mounts the existing Better Auth instance at the configured auth path.

const apiHandler = toNextJsHandler({
  handler: async (request) => {
    const { apiHost } = await import("@workspace/api/host")
    return apiHost.fetch(request)
  },
})

/**
 * Next rewrites preserve the public URL on the Request passed to a Route
 * Handler. Hono therefore sees the source path, not the rewrite destination,
 * and its /api/v1 basePath cannot match it. Normalize the two public aliases
 * here before handing the request to Hono.
 */
const dispatch = (request: Request): Response | Promise<Response> => {
  const url = new URL(request.url)
  const normalizedPath = getApiRequestPath(url.pathname)
  if (normalizedPath !== url.pathname) {
    url.pathname = normalizedPath
    return apiHandler(new Request(url, request))
  }
  return apiHandler(request)
}

export const GET = dispatch
export const POST = dispatch

// Next.js auto-implements OPTIONS for a route handler that does not
// export one. The auto-implementation answers 204 with an `Allow`
// header and no CORS headers, and it runs before the request reaches
// the Hono app, so the CORS middleware never sees the preflight. The
// browser then blocks every cross-origin request with a
// non-simple content type, and the POST never leaves the page.
//
// Exporting OPTIONS hands the preflight to Hono, whose CORS
// middleware answers it with `Access-Control-Allow-Origin` and the
// requested headers.
export const OPTIONS = dispatch
