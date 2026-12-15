import { createEnv } from "@t3-oss/env-core"

import { loadDotenvSnapshot, loadRepoEnv, type EnvSnapshot } from "./loader.js"
import { clientSchema, serverInputShape, type ServerEnv } from "./schema.js"

/**
 * Mirror the snapshot into `process.env` so legacy consumers
 * (drizzle.config.ts, scripts, `require("@workspace/env/server")` in
 * `packages/database/src/client.ts`) keep working. The shim is the only
 * place where `process.env` is mutated by this package.
 *
 * Idempotent. Safe to call at module top-level.
 */
loadRepoEnv()

/**
 * Build the validated server env via `@t3-oss/env-core`'s `createEnv`.
 *
 * `createEnv` validates the combined schema synchronously at the moment
 * it is called (see `packages/core/src/index.ts` ~line 360: validate()
 * runs before the Proxy is built). We wrap the call in `getServerEnv()`
 * so the import of `@workspace/env/server` stays side-effect free:
 * tests, scripts, and `setupFiles: ["@workspace/env/server"]` can import
 * without forcing a validation.
 *
 * The snapshot passed as `runtimeEnv` comes from
 * `loadDotenvSnapshot()` and is mutated only by `createEnv`'s own
 * `emptyStringAsUndefined: true` flag. The live `process.env` is not
 * touched from here.
 *
 * The first caller pays the validation cost; subsequent callers read the
 * memoised result. The Proxy shape preserves the existing
 * `serverEnv.DATABASE_URL` access pattern across the codebase (13
 * callers).
 */
let _cached: ServerEnv | null = null

function getServerEnv(): Readonly<ServerEnv> {
  if (_cached) return _cached

  const snapshot = loadDotenvSnapshot() as EnvSnapshot

  const env = createEnv({
    server: serverInputShape,
    client: clientSchema.shape,
    clientPrefix: "NEXT_PUBLIC_",
    runtimeEnv: snapshot,
    emptyStringAsUndefined: true,
    onValidationError: (issues) => {
      console.error("\n[env] Invalid environment variables:")
      for (const issue of issues) {
        console.error(
          `  - ${issue.path?.join(".") ?? "(root)"}: ${issue.message}`
        )
      }
      console.error(
        "\nCopy .env.example to .env at the repo root and fill in the values.\n"
      )
      throw new Error("Invalid environment variables")
    },
  })

  // Materialise the Proxy into a frozen plain object. The Proxy
  // returned by createEnv enforces the server/client boundary on each
  // get; we freeze the snapshot once and serve it from the outer Proxy
  // below. Aliases (AUTH_SECRET -> BETTER_AUTH_SECRET,
  // TEST_DATABASE_URL -> DATABASE_URL) are resolved at this boundary
  // so call sites see only the canonical name.
  const materialised = Object.freeze({
    NODE_ENV: env.NODE_ENV,
    VERCEL_ENV: env.VERCEL_ENV,
    DATABASE_URL: env.DATABASE_URL,
    TEST_DATABASE_URL: env.TEST_DATABASE_URL ?? env.DATABASE_URL,
    BETTER_AUTH_URL: env.BETTER_AUTH_URL,
    MCP_RESOURCE_URL: env.MCP_RESOURCE_URL,
    BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET ?? env.AUTH_SECRET,
    UPSTASH_REDIS_REST_URL: env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: env.UPSTASH_REDIS_REST_TOKEN,
    ALLOWED_ORIGINS: env.ALLOWED_ORIGINS,
    RESEND_API_KEY: env.RESEND_API_KEY,
    RESEND_FROM_EMAIL: env.RESEND_FROM_EMAIL,
    RESEND_FROM_NAME: env.RESEND_FROM_NAME,
    PROJECT_INQUIRY_SUPPORT_EMAIL: env.PROJECT_INQUIRY_SUPPORT_EMAIL,
    MAIL_TRANSPORT: env.MAIL_TRANSPORT,
    RESEND_PLAYBOOK_TOPIC_ID: env.RESEND_PLAYBOOK_TOPIC_ID,
    RESEND_NEWSLETTER_TOPIC_ID: env.RESEND_NEWSLETTER_TOPIC_ID,
    RATE_LIMIT_PER_MINUTE: env.RATE_LIMIT_PER_MINUTE,
    GITHUB_TOKEN: env.GITHUB_TOKEN,
    GITHUB_CLIENT_ID: env.GITHUB_CLIENT_ID,
    GITHUB_CLIENT_SECRET: env.GITHUB_CLIENT_SECRET,
    GITHUB_APP_CLIENT_ID: env.GITHUB_APP_CLIENT_ID,
    GITHUB_APP_CLIENT_SECRET: env.GITHUB_APP_CLIENT_SECRET,
    GITHUB_APP_SLUG: env.GITHUB_APP_SLUG,
    GITHUB_APP_TOKEN_ENCRYPTION_KEY: env.GITHUB_APP_TOKEN_ENCRYPTION_KEY,
    NEON_API_KEY: env.NEON_API_KEY,
    NEON_DEFAULT_REGION: env.NEON_DEFAULT_REGION,
    NEON_DATABASE_ENCRYPTION_KEY: env.NEON_DATABASE_ENCRYPTION_KEY,
    VERCEL_API_TOKEN: env.VERCEL_API_TOKEN,
    VERCEL_TEAM_ID: env.VERCEL_TEAM_ID,
    STRIPE_SECRET_KEY: env.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: env.STRIPE_WEBHOOK_SECRET,
    STRIPE_PRO_MONTHLY_PRICE_ID: env.STRIPE_PRO_MONTHLY_PRICE_ID,
    // Inter-app URL configuration. Read from serverEnv by
    // apps/app's proxy and apps/cli's RPCLink; apps/web reads the
    // NEXT_PUBLIC_* mirror via clientEnv for browser-side code.
    WEB_URL: env.WEB_URL,
    APP_URL: env.APP_URL,
    DOCS_URL: env.DOCS_URL,
    API_BASE_URL: env.API_BASE_URL,
    PARENT_DOMAIN: env.PARENT_DOMAIN,
    R2_ACCOUNT_ID: env.R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID: env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: env.R2_SECRET_ACCESS_KEY,
    R2_AVATARS_BUCKET: env.R2_AVATARS_BUCKET,
    R2_ENDPOINT: env.R2_ENDPOINT,
    R2_REGION: env.R2_REGION,
    R2_TEMPLATE_RELEASES_BUCKET: env.R2_TEMPLATE_RELEASES_BUCKET,
    R2_TEMPLATE_RELEASES_STAGING_BUCKET:
      env.R2_TEMPLATE_RELEASES_STAGING_BUCKET,
    CRON_SECRET: env.CRON_SECRET,
    // Test-only override for the email-verification-on-invitation
    // contract. See `schema.ts` for the rationale. The default
    // ("true") is applied by the schema when the env var is absent.
    REQUIRE_EMAIL_VERIFICATION_ON_INVITATION:
      env.REQUIRE_EMAIL_VERIFICATION_ON_INVITATION,
  }) satisfies Readonly<ServerEnv>

  // Runtime assertion: no NEXT_PUBLIC_* may leak through the server face.
  // The previous hand-rolled Proxy trap list ran on every access; this
  // fires once at materialisation. Compile-time catches it via the
  // schema's clientPrefix contract.
  for (const key of Object.keys(materialised)) {
    if (key.startsWith("NEXT_PUBLIC_")) {
      throw new Error(
        `[env] serverEnv exposes NEXT_PUBLIC_* key: ${key}. ` +
          `NEXT_PUBLIC_* belongs to clientEnv, not serverEnv.`
      )
    }
  }

  _cached = materialised
  return _cached
}

/**
 * Lazy server env. Validation fires on first property access, not at
 * import time. This preserves the existing contract used by:
 *
 *   - vitest config (`setupFiles: ["@workspace/env/server"]`)
 *   - drizzle-kit (`drizzle.config.ts`)
 *   - the `require("@workspace/env/server")` path in
 *     `packages/database/src/client.ts`
 *   - the side-effect-only `import "@workspace/env/server"` form
 *
 * Migration entry point for callers that want explicit control:
 *   import { getServerEnv } from "@workspace/env/server"
 *   const env = getServerEnv()
 */
export const serverEnv: Readonly<ServerEnv> = new Proxy(
  // lint exception: this empty target preserves lazy validation while the proxy supplies each property.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  {} as Readonly<ServerEnv>,
  {
    get(_target, prop) {
      if (typeof prop === "symbol") return undefined
      const env = getServerEnv()
      const value = Reflect.get(env, prop)
      return value === undefined ? undefined : value
    },
    has(_target, prop) {
      if (typeof prop === "symbol") return false
      return Reflect.has(getServerEnv(), prop)
    },
    ownKeys() {
      return Reflect.ownKeys(getServerEnv())
    },
    getOwnPropertyDescriptor(_target, prop) {
      if (typeof prop === "symbol") return undefined
      const descriptor = Object.getOwnPropertyDescriptor(getServerEnv(), prop)
      if (!descriptor) return undefined
      // The proxy target is an empty, extensible object, so the
      // invariant requires reporting `configurable: true` for every
      // key the target does not own. The materialised object is
      // frozen, so its own descriptors say `configurable: false`;
      // passing them through makes `Object.keys(serverEnv)` throw a
      // TypeError.
      return { ...descriptor, configurable: true }
    },
  }
)

export { getServerEnv }
