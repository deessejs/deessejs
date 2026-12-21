import { createORPCClient } from "@orpc/client"
import { RPCLink } from "@orpc/client/fetch"
import type { RouterClient } from "@orpc/server"
import { BlogPostsPageV1, type AvatarUploadResponseV1 } from "@workspace/contracts/v1"
import { z } from "zod"
import type { appRouter } from "@/orpc/index.js"
import { API_AUTH_PATH, API_BASE_PATH, API_RPC_PATH } from "@/constants/base-path.js"

/**
 * Browser-only transport options. Apps may supply the host and shape each
 * call's RequestInit from its context. The package performs the request.
 */
export type WebClientOptions<TContext extends Record<string, unknown> = Record<string, never>> = {
  url?: string | (() => string)
  requestInit?: (
    init: RequestInit,
    options: { context?: TContext },
    requestUrl: string
  ) => RequestInit
}

export type WebClient<TContext extends Record<string, unknown> = Record<string, never>> =
  RouterClient<typeof appRouter, TContext>

export type BlogPostsPageQuery = {
  page: number
  tag?: string | undefined
}

export type BlogPostsPage<TPost> = {
  posts: ReadonlyArray<TPost>
  hasMore: boolean
  page: number
}

/**
 * Load one page of blog posts from the API blog route at `origin`. The caller
 * names the post type it renders.
 */
export async function getBlogPostsPage<TPost>(
  origin: URL | string,
  query: BlogPostsPageQuery,
): Promise<BlogPostsPage<TPost>> {
  const url = new URL(`${API_BASE_PATH}/blog/posts`, origin)
  url.searchParams.set("page", String(query.page))
  if (query.tag) url.searchParams.set("tag", query.tag)
  const response = await globalThis.fetch(url)
  if (!response.ok) throw new Error("Could not load posts")
  const payload: unknown = await response.json()
  return BlogPostsPageV1(z.custom<TPost>()).parse(payload)
}

/**
 * Send an image to the `uploadUrl` and `requiredHeaders` of an upload the
 * avatar procedure issued. The type narrows the input to those two fields but
 * does not check the URL. The trust boundary is the procedure that issued it.
 */
export async function uploadAvatarImage(
  upload: Pick<AvatarUploadResponseV1, "uploadUrl" | "requiredHeaders">,
  file: Blob,
): Promise<void> {
  const response = await globalThis.fetch(upload.uploadUrl, {
    method: "PUT",
    headers: upload.requiredHeaders,
    body: file,
  })
  if (!response.ok) throw new Error("Could not upload this image.")
}

/** Fetch one published design-system item from the API registry route. */
export function fetchPublishedDesignSystemItem(
  origin: URL | string,
  kind: "component" | "section",
  slug: string,
): Promise<Response> {
  const path = kind === "component" ? "components" : "sections"
  return globalThis.fetch(
    new URL(`${API_BASE_PATH}/r/${path}/${slug}.json`, origin),
    { cache: "no-store" },
  )
}

/** Fetch the published design-system catalogue from the API registry route. */
export function fetchPublishedDesignSystemCatalogue(
  origin: URL | string,
): Promise<Response> {
  return globalThis.fetch(
    new URL(`${API_BASE_PATH}/r/design-system.json`, origin),
    { cache: "no-store" },
  )
}

declare global {
  var __deessejsAuthFetchInstalled: boolean | undefined
}

/** The first argument the global fetch accepts, taken from its own signature. */
type FetchInput = Parameters<typeof fetch>[0]

/**
 * Rewrite Better Auth requests to the origin that `resolveOrigin` returns.
 * Vercel previews need this because the build-time base URL points at
 * production. The install is a browser-only no-op on the server and runs
 * once per page, so Fast Refresh and HMR do not patch twice.
 */
export function installAuthOriginRewrite(resolveOrigin: () => string): void {
  if (!("window" in globalThis)) return
  if (globalThis.__deessejsAuthFetchInstalled) return

  const authPathPrefix = `${API_AUTH_PATH}/`
  const originalFetch = globalThis.fetch.bind(globalThis)

  // Reflect.set replaces the global without assigning to a property that
  // @types/node declares as a function. It returns false when the global is
  // not writable, so the failure is raised here instead of leaving auth
  // requests unrewritten. The once-per-page flag is set only after success,
  // so a failed install can be retried.
  const installed = Reflect.set(globalThis, "fetch", function patchedFetch(
    input: FetchInput,
    init?: RequestInit,
  ): Promise<Response> {
    const url = resolveRequestUrl(input)
    if (url && url.pathname.startsWith(authPathPrefix)) {
      const rewritten = new URL(url.pathname + url.search + url.hash, resolveOrigin())
      return originalFetch(rewritten, init)
    }
    return originalFetch(input, init)
  })
  if (!installed) {
    throw new Error("Could not install the auth origin rewrite: globalThis.fetch is not writable.")
  }
  globalThis.__deessejsAuthFetchInstalled = true
}

function resolveRequestUrl(input: FetchInput): URL | null {
  if (typeof input === "string") {
    try {
      return new URL(input, getPageOrigin())
    } catch {
      return null
    }
  }
  if (input instanceof URL) return input
  if (typeof Request !== "undefined" && input instanceof Request) {
    try {
      return new URL(input.url)
    } catch {
      return null
    }
  }
  return null
}

function getPageOrigin(): string {
  const pageLocation = Reflect.get(globalThis, "location")
  if (
    typeof pageLocation !== "object" ||
    pageLocation === null ||
    !("origin" in pageLocation) ||
    typeof pageLocation.origin !== "string"
  ) {
    throw new Error("A page URL is required when creating a browser client")
  }
  return pageLocation.origin
}

/** Create a typed browser client without importing the API server runtime. */
export function createWebClient<TContext extends Record<string, unknown> = Record<string, never>>(
  options: WebClientOptions<TContext> = {},
): WebClient<TContext> {
  const { requestInit } = options
  const link = new RPCLink({
    url: options.url ?? (() => new URL(API_RPC_PATH, getPageOrigin()).toString()),
    fetch: (request, init, callOptions) => {
      const requestUrl =
        typeof request === "string"
          ? request
          : request instanceof URL
            ? request.toString()
            : request.url
      return globalThis.fetch(
        request,
        requestInit ? requestInit(init, callOptions, requestUrl) : init
      )
    },
  })
  return createORPCClient<WebClient<TContext>>(link)
}
