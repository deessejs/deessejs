// Type-only import: `appRouter` is referenced exclusively as `typeof
// appRouter` in the typed-client shape below. Tree-shaking the runtime
// value out keeps node-only modules transitively pulled by the API
// router (resend SDK, @workspace/env/server via dotenv loader,
// `node:crypto` in the rate-limit primitive) out of the
// marketing-site client bundle. The previous value-level import worked
// for the existing routes because those routes pulled nothing
// node-only: the new `playbook` route does (it imports
// `@workspace/email`, which uses `node:crypto`-backed modules), so
// the import is now tightened to type-only.
import { createWebClient, type WebClient } from "@workspace/api/client/web"
import { API_RPC_PATH } from "@workspace/api/base-path"

import { apiBaseUrl } from "@/lib/preview-urls"

/**
 * Per-call context advertised by the marketing-site oRPC client.
 * Carries Next.js App Router ISR directives through to the
 * underlying `fetch` hook — the only place the directive can be
 * applied (see `https://orpc.dev/docs/client/rpc-link`,
 * `https://nextjs.org/docs/app/api-reference/functions/fetch`).
 *
 * Naming note: this is a **client-local** fetch hook option, NOT
 * the server-side `BaseContext` (`packages/api/src/orpc/base-context.ts`).
 * They are separate types with separate lifecycles. Renamed from
 * `MarketingCallContext` to `FetchCacheOptions` to make the
 * distinction self-documenting at call-sites.
 */
export type FetchCacheOptions = {
  cache?: { tag?: string; revalidate?: number }
}

const COMMUNITY_TRACE_HEADER = "x-deesse-community-attempt-id"
const COMMUNITY_TRACE_START_AT_ENV = "DEESSE_COMMUNITY_LIST_DIAGNOSTIC_START_AT"
const COMMUNITY_TRACE_WINDOW_MS = 30 * 60 * 1_000
const COMMUNITY_TRACE_SAMPLE_RATE = 0.1
const COMMUNITY_TRACE_MAX_EVENTS = 128
const COMMUNITY_TRACE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
let communityTraceEvents = 0

const isCommunityTraceWindowActive = (rawStartAt: string | undefined, now: number): boolean => {
  if (!rawStartAt) return false
  const startAt = Date.parse(rawStartAt)
  if (!Number.isFinite(startAt)) return false
  if (new Date(startAt).toISOString() !== rawStartAt) return false
  return now >= startAt && now < startAt + COMMUNITY_TRACE_WINDOW_MS
}

/**
 * Apply Next.js ISR directives (`next.revalidate`, `next.tags`)
 * to a `RequestInit`, sourced from the per-call
 * `options.context.cache` shape.
 *
 * Pure function: same inputs → same outputs. Falls back to the
 * legacy site-wide default (`revalidate: 600`, tag `"templates"`)
 * when `cacheDirective` is missing, so a future call-site that
 * forgets to set context does not silently change cache
 * semantics — exactly the situation that produced the cache
 * poisoning in issue #81.
 *
 * Exported so a colocated unit test can pin the translation
 * contract; not part of the call-site surface.
 */
export const buildFetchIsrInit = (
  init: RequestInit | undefined,
  cacheDirective: FetchCacheOptions["cache"],
  traceCommunityList = false,
  now = Date.now(),
  random = Math.random(),
  createAttemptId = () => globalThis.crypto.randomUUID(),
  emitTrace = (attemptId: string) =>
    console.info(JSON.stringify({ msg: "community_list_web_fetch_started", attemptId }))
): RequestInit => {
  const revalidate = cacheDirective?.revalidate ?? 600
  const tags = cacheDirective?.tag ? [cacheDirective.tag] : ["templates"]
  let headers: HeadersInit | undefined = init?.headers
  const rawStartAt =
    typeof process === "undefined"
      ? undefined
      : process.env[COMMUNITY_TRACE_START_AT_ENV]
  const active =
    traceCommunityList &&
    isCommunityTraceWindowActive(rawStartAt, now) &&
    random < COMMUNITY_TRACE_SAMPLE_RATE &&
    communityTraceEvents < COMMUNITY_TRACE_MAX_EVENTS

  if (active) {
    try {
      const attemptId = createAttemptId()
      if (COMMUNITY_TRACE_UUID.test(attemptId)) {
        const requestHeaders = new Headers(init?.headers)
        requestHeaders.set(COMMUNITY_TRACE_HEADER, attemptId)
        headers = requestHeaders
        communityTraceEvents += 1
        emitTrace(attemptId)
      }
    } catch {
      // Diagnostic output must never prevent the catalogue fetch.
    }
  }

  return {
    ...init,
    ...(headers === undefined ? {} : { headers }),
    next: { revalidate, tags },
  }
}

/**
 * Typed oRPC client for the marketing site.
 *
 * `API_RPC_PATH` is the path part of the oRPC endpoint URL (defined
 * in @workspace/api/base-path, source
 * packages/api/src/constants/base-path.ts). The host part is
 * `clientEnv.NEXT_PUBLIC_API_BASE_URL` (declared in @workspace/env);
 * together they form the full oRPC endpoint URL via
 * `new URL(API_RPC_PATH, clientEnv.NEXT_PUBLIC_API_BASE_URL)`.
 * The same path constant is read by apps/app's lib/orpc.ts and by
 * Hono's `basePath(API_BASE_PATH)` server-side. Renaming the API
 * prefix means editing the constant, updating the env var on Vercel,
 * and moving the Next.js catch-all directory; nothing else.
 *
 * Cache behavior (issue #81):
 *   `RPCLink` exposes per-call `context` to its `fetch` hook. We use
 *   that hook to thread Next.js App Router ISR directives
 *   (`next.revalidate`, `next.tags`) onto the standard `fetch` `init`,
 *   with two distinct shapes keyed by tag:
 *
 *     - `templates:live` (revalidate: 0) — used by live runtime RSCs
 *       (the index page, the detail page, and on-demand metadata).
 *       revalidate=0 keeps the data cache fresh on each request, so a
 *       transient failure does NOT pin a poisoned `{ templates: [] }`
 *       body for ten minutes. The error propagates to the segment's
 *       `error.tsx` boundary instead.
 *
 *     - `templates:static` (revalidate: 600) — used only by
 *       `generateStaticParams`. The slug list survives across builds
 *       and a transient failure at build time is recovered locally
 *       (the call-site returns `[]` so the build still ships; runtime
 *       on-demand rendering covers the missing slugs).
 *
 *   Call-sites opt in by passing a per-call context with a `cache`
 *   shape (`{ tag: string, revalidate: number }`). Without context,
 *   we fall back to the legacy site-wide behavior (`revalidate: 600`,
 *   tag `"templates"`) so a future call-site that forgets to set
 *   context does not silently change cache semantics.
 *
 *   We previously rejected per-call context in favor of a site-wide
 *   tag. Issue #81 proved that approach unsafe: a single runtime error
 *   cached `{ templates: [] }` under the site-wide tag and pinned the
 *   empty-state for ten minutes. See
 *
 *
 *   No `revalidateTag` purge route exists in this repo today; if one
 *   is added later, target `templates:live` for runtime content.
 *
 * The router is imported from `@workspace/api/router` (subpath) and the
 * path from `@workspace/api/base-path` (subpath) — *not* the main barrel.
 * Importing from `@workspace/api` would load server composition, including Core auth and
 * `@workspace/database` → `postgres` into the client bundle, which
 * Turbopack cannot satisfy (node builtins `net`/`tls`/`perf_hooks`).
 */
const apiUrl = new URL(API_RPC_PATH, apiBaseUrl).toString()

/**
 * Typed oRPC client. We re-type the inferred context with
 * `FetchCacheOptions` so the per-call `cache` shape is accepted by
 * TypeScript while server-side context fields remain available.
 */
export type ORPCClient = WebClient<FetchCacheOptions>

export const orpc: ORPCClient = createWebClient<FetchCacheOptions>({
  url: apiUrl,
  requestInit: (init, options, requestUrl) =>
    buildFetchIsrInit(
      init,
      options?.context?.cache,
      new URL(requestUrl).pathname.endsWith("/templates/community/list")
    ),
})

/**
 * Tag a call as "live runtime, do not poison the cache on failure".
 * Pass as the second argument to any `orpc.*` call.
 */
export const liveCache = {
  context: { cache: { revalidate: 0, tag: "templates:live" } },
} as const

/**
 * Tag a call as "build-time static param collection, return empty
 * on failure so the build ships". Tag is namespaced to avoid
 * colliding with the live cache.
 */
export const staticParamsCache = {
  context: { cache: { revalidate: 600, tag: "templates:static" } },
} as const
