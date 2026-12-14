import { createORPCClient } from "@orpc/client"
import { RPCLink } from "@orpc/client/fetch"
import type { RouterClient } from "@orpc/server"
import type { AvatarUploadResponseV1 } from "@workspace/contracts/v1"
import type { appRouter } from "../orpc/index.js"
import { API_BASE_PATH, API_RPC_PATH } from "../constants/base-path.js"

/**
 * Browser-only transport options. Apps may supply the host and shape each
 * call's RequestInit from its context. The package performs the request.
 */
export type WebClientOptions<TContext extends Record<string, unknown> = Record<string, never>> = {
  url?: string | (() => string)
  requestInit?: (init: RequestInit, options: { context?: TContext }) => RequestInit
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
 * Load one page of blog posts. The request goes to the web origin's
 * `/api/blog/posts`, which `apps/web` rewrites to the API blog route, so the
 * call stays same-origin. The caller names the post type it renders.
 */
export async function getBlogPostsPage<TPost>(
  query: BlogPostsPageQuery,
): Promise<BlogPostsPage<TPost>> {
  const params = new URLSearchParams({ page: String(query.page) })
  if (query.tag) params.set("tag", query.tag)
  const response = await globalThis.fetch(`/api/blog/posts?${params.toString()}`)
  if (!response.ok) throw new Error("Could not load posts")
  const page: BlogPostsPage<TPost> = await response.json()
  return page
}

/**
 * Upload an image to the storage URL that the avatar procedure issued for it.
 * It accepts only the issued upload, so the storage capability stays on the
 * contract that created it.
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

/** Fetch the published design-system catalogue from the API registry route. */
export function fetchPublishedDesignSystemCatalogue(
  origin: URL | string,
): Promise<Response> {
  return globalThis.fetch(
    new URL(`${API_BASE_PATH}/r/design-system.json`, origin),
    { cache: "no-store" },
  )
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
    fetch: (request, init, callOptions) =>
      globalThis.fetch(request, requestInit ? requestInit(init, callOptions) : init),
  })
  return createORPCClient<WebClient<TContext>>(link)
}
