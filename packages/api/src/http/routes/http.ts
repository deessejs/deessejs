import { timingSafeEqual } from "node:crypto"
import { Readable } from "node:stream"
import { auth } from "@workspace/auth"
import { serverEnv } from "@workspace/env/server"
import projectSchema from "@workspace/registry/schema/project/v1.json"
import type { Context, Hono } from "hono"
import { VERSION, MIN_SUPPORTED_VERSION } from "../../constants/version.js"
import type { ApiEnv } from "../env.js"
import { rateLimit } from "../middleware/rate-limit.js"
import { mountGitHubAppSetup } from "./github-app.js"
import {
  cleanupAvatars,
  resolveAvatarImageAccess,
} from "@workspace/core/avatars"
import { getAvatarStorage } from "@workspace/core/avatars/storage"
import {
  cleanupTemplateImageUploads,
  resolveTemplateImageAccess,
} from "@workspace/core/templates"
import { checkApplicationDatabaseConnection } from "@workspace/core"
import { cleanupExpiredDesignSystemPreviewUploads } from "@workspace/core/design-system"
import { cleanupExpiredManagedReleaseUploads } from "@workspace/core/managed-releases/providers"
import { mountBlogRoutes } from "./blog.js"
import { mountChangelogRoutes } from "./changelog.js"
import { mountRegistryRoutes } from "./registry.js"
import { mountMcpRoutes } from "./mcp.js"

async function streamImage(
  c: Context<ApiEnv>,
  key: string,
  cacheControl: string
) {
  const image = await getAvatarStorage().getObject(key)
  if (!image.body) return c.notFound()
  c.header("Cache-Control", cacheControl)
  c.header("Content-Type", "image/webp")
  c.header("X-Content-Type-Options", "nosniff")
  if (image.contentLength !== undefined)
    c.header("Content-Length", String(image.contentLength))
  return c.body(Readable.toWeb(image.body))
}

/**
 * Direct HTTP routes that do not go through oRPC:
 *   - `GET /health`    — liveness probe, no dependencies.
 *   - `GET /version`   — server version probe. Cached aggressively.
 *   - `GET /ready`     — readiness probe, pings Postgres.
 *   - `*  /auth/*`     — Better Auth handler (login, signup, ...).
 *   - `GET /github-app/*`: GitHub App OAuth and installation callbacks.
 *
 * The oRPC router handles everything under `/rpc/*`. Adding a new
 * direct HTTP route is a deliberate choice (a non-RPC endpoint);
 * most procedures belong in `orpc/routes/` and are grouped by context.
 */
export const mountHttp = (api: Hono<ApiEnv>): void => {
  mountMcpRoutes(api)
  mountRegistryRoutes(api)
  mountBlogRoutes(api)
  mountChangelogRoutes(api)
  // Liveness — cheap, always 200 unless the process is dead.
  api.get("/health", (c) =>
    c.json({ status: "ok", timestamp: new Date().toISOString() })
  )

  // Public project configuration schema. The app domain rewrites the
  // canonical root URL to this API route.
  api.get("/schema/project/v1.json", (c) => {
    c.header(
      "Cache-Control",
      "public, max-age=3600, stale-while-revalidate=86400"
    )
    return c.json(projectSchema)
  })

  // Server version probe — public, no auth, rate-limited. Cached
  // for 10 minutes because the values change only at release time.
  api.get("/version", rateLimit(serverEnv.RATE_LIMIT_PER_MINUTE), (c) => {
    c.header(
      "Cache-Control",
      "public, max-age=600, stale-while-revalidate=86400"
    )
    return c.json({
      version: VERSION,
      minSupported: MIN_SUPPORTED_VERSION,
    })
  })

  // Readiness — pings Postgres. db.execute throws on connection
  // failure (ECONNREFUSED, ETIMEDOUT, pool exhaustion); the catch
  // returns 503, the signal Kubernetes/LBs need to stop routing.
  api.get("/ready", async (c) => {
    try {
      await checkApplicationDatabaseConnection()
      return c.json({ status: "ready" })
    } catch {
      return c.json({ status: "not ready" }, 503)
    }
  })

  api.get("/images/:objectId", async (c) => {
    const viewer = c.get("user")
    const objectId = c.req.param("objectId")
    if (!/^[0-9a-f-]{36}$/i.test(objectId)) {
      return c.notFound()
    }

    const avatar = await resolveAvatarImageAccess(objectId, viewer?.id)
    if (avatar) return streamImage(c, avatar.objectKey, "private, no-store")

    const templateImage = await resolveTemplateImageAccess(objectId, viewer?.id)
    if (!templateImage) return c.notFound()
    return streamImage(
      c,
      templateImage.objectKey,
      templateImage.isPublic
        ? "public, max-age=300, immutable"
        : "private, no-store"
    )
  })

  api.get("/internal/avatars/cleanup", async (c) => {
    const secret = serverEnv.CRON_SECRET
    if (!secret) return c.json({ error: "Cleanup is not configured." }, 503)
    const authorization = c.req.header("authorization") ?? ""
    const provided = Buffer.from(authorization.replace(/^Bearer\s+/i, ""))
    const expected = Buffer.from(secret)
    if (
      !/^Bearer\s+/i.test(authorization) ||
      provided.byteLength !== expected.byteLength ||
      !timingSafeEqual(provided, expected)
    ) {
      return c.json({ error: "Unauthorized." }, 401)
    }
    const avatars = await cleanupAvatars(getAvatarStorage)
    const templateImages = await cleanupTemplateImageUploads(getAvatarStorage)
    const designSystemImages = await cleanupExpiredDesignSystemPreviewUploads({
      storage: getAvatarStorage(),
    })
    return c.json({ ...avatars, templateImages, designSystemImages })
  })

  api.get("/internal/managed-releases/cleanup", async (c) => {
    const secret = serverEnv.CRON_SECRET
    if (!secret) return c.json({ error: "Cleanup is not configured." }, 503)
    const authorization = c.req.header("authorization") ?? ""
    const provided = Buffer.from(authorization.replace(/^Bearer\s+/i, ""))
    const expected = Buffer.from(secret)
    if (
      !/^Bearer\s+/i.test(authorization) ||
      provided.byteLength !== expected.byteLength ||
      !timingSafeEqual(provided, expected)
    ) {
      return c.json({ error: "Unauthorized." }, 401)
    }
    return c.json(await cleanupExpiredManagedReleaseUploads())
  })

  // Better Auth — login, signup, session, etc.
  api.on(["POST", "GET"], "/auth/*", (c) => auth.handler(c.req.raw))

  mountGitHubAppSetup(api)
}
