"use client"

import { installAuthOriginRewrite } from "@workspace/api/client/web"
import { getAuthBaseUrl } from "@/lib/auth-base-url"

/**
 * Installs the Better Auth origin rewrite that `packages/api` owns. The
 * rewrite sends `/api/v1/auth/*` requests to `getAuthBaseUrl()` (the page
 * origin on Vercel previews, the configured env var elsewhere). The install
 * runs as a side effect of importing this module from `auth-client.ts`.
 */
installAuthOriginRewrite(getAuthBaseUrl)
