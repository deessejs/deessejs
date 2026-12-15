import { z } from "zod"

/**
 * Server-side env contract.
 *
 * Required in every runtime that imports `@workspace/env/server`:
 *   - DATABASE_URL          Postgres connection string
 *
 * Optional (defaults shown):
 *   - NODE_ENV              "development" | "test" | "production"
 *   - TEST_DATABASE_URL     Alias for DATABASE_URL when unset
 *   - BETTER_AUTH_SECRET    >=32 chars in prod; optional in dev/test
 *                           (better-auth auto-generates a dev-only default)
 *                           Generate: openssl rand -base64 32
 *   - AUTH_SECRET           Alias for BETTER_AUTH_SECRET (also validated
 *                           against the 32-char minimum when present)
 *   - BETTER_AUTH_URL       Defaults to http://localhost:3000
 *   - ALLOWED_ORIGINS       CSV. Defaults to localhost dev origins.
 *
 * BETTER_AUTH_SECRET note: better-auth validates the secret internally.
 * In production (NODE_ENV=production), it throws if unset. In dev/test,
 * it uses a built-in default. Making it optional here lets the test
 * suite run without env vars while still enforcing it at prod startup.
 */

/**
 * Canonical host URL (no trailing slash) used by the inter-app URL
 * configuration. Every inter-app link is built as `new URL(path, host)`;
 * a trailing slash on the base URL would
 * be silently neutralised by `new URL`'s resolution rules but
 * hides a contributor mistake behind a non-obvious normalisation.
 * The `.refine` rejects the value at parse time so the mistake
 * surfaces locally before CI.
 *
 * Exported so a colocated unit test (`tests/unit/schema.urls.test.ts`)
 * can pin the validation contract; not part of the runtime surface.
 */
export const canonicalUrl = z
  .string()
  .url()
  .refine((v) => !v.endsWith("/"), {
    message:
      "Inter-app URL must not end with a trailing slash. " +
      "Call sites use new URL(path, base) which already normalises.",
  })

/** API endpoints are composed from this value, so it must be a bare origin. */
const apiOrigin = canonicalUrl.refine((value) => new URL(value).origin === value, {
  message: "API base URL must be a bare origin without a path, query, or fragment.",
})

export const apiBaseUrlSchema = apiOrigin.default("http://localhost:3001")

const csv = z.string().transform((s) =>
  s
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
)

/**
 * Alias resolution lives in the consumer (server.ts), not in the schema.
 *
 * `AUTH_SECRET` is a historical alias for `BETTER_AUTH_SECRET`.
 * `TEST_DATABASE_URL` is a historical alias for `DATABASE_URL`. Both
 * pairs are declared as separate optional fields; the .superRefine
 * accepts either; the production gate looks at the resolved value
 * (alias wins when the canonical is unset). The two consumers of the
 * schema (this file + scripts/env-check.ts) honour the same convention
 * because the rule is symmetric: at least one of each pair must hold
 * its invariant under NODE_ENV=production.
 *
 * Why an object-level .transform() would be wrong: Zod 4 runs
 * .superRefine() before .transform(), and .transform().pipe() around
 * a stricter object drops the `? optional` markers in the inferred
 * type, so .pipe() loses the `BETTER_AUTH_SECRET?: string` shape that
 * `ServerEnv` consumers depend on. Avoiding the transform keeps the
 * inferred type matching what consumers expect.
 */
export const mcpResourceUrlSchema = z
  .string()
  .url()
  .default("http://localhost:3001/api/v1/mcp")
  .refine(
    (value) => !value.endsWith("/"),
    "MCP_RESOURCE_URL must not end with a slash"
  )

// Schema is strict: `z.enum(["true", "false"])` (NOT
// `z.coerce.boolean()`, which would coerce the string "false" to
// `true` because any non-empty string is truthy in JS).
export const requireEmailVerificationOnInvitationSchema = z
  .enum(["true", "false"])
  .default("true")

export const serverInputShape = {
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  // Vercel distinguishes preview and production deployments even though
  // both run with NODE_ENV=production. Cache keys use this to isolate them.
  VERCEL_ENV: z.enum(["development", "preview", "production"]).optional(),
  DATABASE_URL: z.string().url().optional(),
  TEST_DATABASE_URL: z.string().url().optional(),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  MCP_RESOURCE_URL: mcpResourceUrlSchema,
  // Optional. In production, better-auth throws if unset.
  // In dev/test, better-auth uses a built-in default secret.
  // We only validate length when the value is present (prevents crash in test).
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, "Run: openssl rand -base64 32 (>= 32 chars required)")
    .optional(),
  // Historical alias for BETTER_AUTH_SECRET. Same length constraint when
  // present; the resolution happens in the consumer (server.ts) and in
  // scripts/env-check.ts, both of which treat either name as the secret.
  AUTH_SECRET: z.string().min(32).optional(),
  // Upstash is optional for services that do not compose the cache. The API
  // requires both values in production. These server-only values are never
  // part of clientSchema.
  UPSTASH_REDIS_REST_URL: z
    .url()
    .refine((value) => value.startsWith("https://"), {
      message: "Upstash Redis REST URL must use HTTPS",
    })
    .optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
  ALLOWED_ORIGINS: csv.default([]),

  // Mailer: Resend (prod)
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.string().email().default("onboarding@resend.dev"),
  RESEND_FROM_NAME: z.string().min(1).default("DeesseJS"),
  PROJECT_INQUIRY_SUPPORT_EMAIL: z
    .string()
    .email()
    .default("support@deessejs.com"),

  // Mailer: transport selector
  //   "console" (default) → logs to stdout, zero infrastructure
  //   "resend"            → production, uses RESEND_API_KEY
  MAIL_TRANSPORT: z.enum(["console", "resend"]).default("console"),

  // Resend Topic ID for the playbook marketing opt-in list.
  // A Topic is a subscription preference ("DeesseJS updates"),
  // which is the right primitive here: a Segment is for internal
  // ranking, and a contact can belong to both.
  // Optional in dev (signups skip the topic subscription with a
  // warning); required in production. The signup handler treats
  // the Resend call as best-effort: a Resend failure does NOT
  // block the PDF email, only the topic subscription.
  RESEND_PLAYBOOK_TOPIC_ID: z.string().min(1).optional(),
  RESEND_NEWSLETTER_TOPIC_ID: z.string().min(1).optional(),

  // Per-IP fixed-window limit on /api/v1/templates and /api/v1/version.
  // The API shares counters through Upstash across runtime instances.
  // 100/min is enough for a CLI that polls once per session and a
  // marketing site that revalidates every 10 minutes.
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(100),

  // Optional token used by the API's credentialed GitHub REST adapter.
  // When unset, requests use GitHub's anonymous rate limit.
  GITHUB_TOKEN: z.string().optional(),

  // GitHub OAuth credentials (optional). Used by better-auth's
  // `socialProviders.github` block in packages/core/src/auth/index.ts to
  // light up "Continue with GitHub". CI / Vitest run without these
  // (mirrors BETTER_AUTH_SECRET's optional treatment). The required
  // `user:email` scope is configured on the OAuth App side
  // (Permissions > Account Permissions > Email Addresses > Read-only),
  // NOT here. See the GitHub-OAuth notes on Nuclino.
  GITHUB_CLIENT_ID: z.string().min(1).optional(),
  GITHUB_CLIENT_SECRET: z.string().min(1).optional(),

  // GitHub App OAuth credentials are separate from the OAuth App used for
  // "Continue with GitHub". The user connection tokens are encrypted with
  // the dedicated 32-byte key below.
  GITHUB_APP_CLIENT_ID: z.string().min(1).optional(),
  GITHUB_APP_CLIENT_SECRET: z.string().min(1).optional(),
  GITHUB_APP_SLUG: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  GITHUB_APP_TOKEN_ENCRYPTION_KEY: z
    .string()
    .regex(/^[A-Za-z0-9+/]{43}=$/)
    .optional(),

  // DS-managed Neon provisioning. Use a dedicated customer-resource
  // organization and a separate key for encrypted database credentials.
  NEON_API_KEY: z.string().min(1).optional(),
  NEON_DEFAULT_REGION: z
    .string()
    .regex(
      /^(?:aws|azure)-[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "NEON_DEFAULT_REGION must be a Neon region identifier"
    )
    .default("aws-us-east-2"),
  NEON_DATABASE_ENCRYPTION_KEY: z
    .string()
    .regex(/^(?:[A-Fa-f0-9]{64}|[A-Za-z0-9+/]{43}=)$/)
    .optional(),

  // Operator-owned Vercel team for explicitly hosted project imports.
  VERCEL_API_TOKEN: z.string().min(1).optional(),
  VERCEL_TEAM_ID: z.string().min(1).optional(),

  // Stripe subscriptions are optional until the operator provisions the
  // Stripe account, webhook endpoint, and Pro prices. The server schema
  // below accepts either no Stripe values or the complete configuration.
  STRIPE_SECRET_KEY: z.string().min(1).optional(),
  STRIPE_WEBHOOK_SECRET: z.string().min(1).optional(),
  STRIPE_PRO_MONTHLY_PRICE_ID: z.string().min(1).optional(),

  // Inter-app URL configuration. Server-side mirrors of the
  // NEXT_PUBLIC_* fields on clientSchema. Used by server-side
  // fetchers (apps/app's proxy, apps/cli's RPCLink, RSC fetches in
  // apps/web when running on Node). Defaults are localhost ports
  // per the dev convention; production values are set on Vercel.
  WEB_URL: canonicalUrl.default("http://localhost:3000"),
  APP_URL: canonicalUrl.default("http://localhost:3001"),
  DOCS_URL: canonicalUrl.default("http://localhost:3002"),
  API_BASE_URL: apiBaseUrlSchema,

  PARENT_DOMAIN: z.string().min(1).optional(),

  // Private R2 bucket for application-managed user and organization avatars.
  R2_ACCOUNT_ID: z.string().min(1).optional(),
  R2_ACCESS_KEY_ID: z.string().min(1).optional(),
  R2_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  R2_AVATARS_BUCKET: z.string().min(1).optional(),
  R2_ENDPOINT: z.url().optional(),
  R2_REGION: z.string().min(1).optional(),
  // Private, separate buckets for staging and sealed managed releases.
  R2_TEMPLATE_RELEASES_BUCKET: z.string().min(1).optional(),
  R2_TEMPLATE_RELEASES_STAGING_BUCKET: z.string().min(1).optional(),
  CRON_SECRET: z.string().min(32).optional(),

  // Test-only override for the email-verification-on-invitation
  // contract. The default is "true"; the production startup guard in
  // `packages/core/src/auth/organization/plugin.ts` refuses to start the
  // process when this is "false" AND `NODE_ENV === "production"`.
  // There is no opt-in variable: the contract is "production is true",
  // full stop. The probe (see `packages/core/scripts/run-invitation-probe.ts`)
  // uses this var to measure the Better Auth 1.7.7 invitation
  // contract on the locked version; it is not part of the runtime
  // contract. No Vercel production environment entry.
  //
  REQUIRE_EMAIL_VERIFICATION_ON_INVITATION: requireEmailVerificationOnInvitationSchema,
}

function validateR2AvatarConfiguration(
  data: z.infer<z.ZodObject<typeof serverInputShape>>,
  ctx: z.RefinementCtx
) {
  const avatarConfiguration = [
    data.R2_ACCOUNT_ID,
    data.R2_ACCESS_KEY_ID,
    data.R2_SECRET_ACCESS_KEY,
    data.R2_AVATARS_BUCKET,
  ]
  const releaseStorageConfigured = Boolean(
    data.R2_TEMPLATE_RELEASES_BUCKET || data.R2_TEMPLATE_RELEASES_STAGING_BUCKET
  )
  if (
    avatarConfiguration.some(Boolean) &&
    !avatarConfiguration.every(Boolean) &&
    !releaseStorageConfigured
  ) {
    ctx.addIssue({
      code: "custom",
      message: "R2 avatar storage configuration must be provided together.",
      path: ["R2_ACCOUNT_ID"],
    })
  }
}

function validateReleaseStorageConfiguration(
  data: z.infer<z.ZodObject<typeof serverInputShape>>,
  ctx: z.RefinementCtx
) {
  const releaseBuckets = [
    data.R2_TEMPLATE_RELEASES_BUCKET,
    data.R2_TEMPLATE_RELEASES_STAGING_BUCKET,
  ]
  if (releaseBuckets.some(Boolean) && !releaseBuckets.every(Boolean)) {
    ctx.addIssue({
      code: "custom",
      message: "Managed release R2 buckets must be configured together.",
      path: ["R2_TEMPLATE_RELEASES_BUCKET"],
    })
  }
  if (
    releaseBuckets.some(Boolean) &&
    (!data.R2_ACCOUNT_ID ||
      !data.R2_ACCESS_KEY_ID ||
      !data.R2_SECRET_ACCESS_KEY)
  ) {
    ctx.addIssue({
      code: "custom",
      message:
        "Managed release buckets require the R2 account ID and access credentials.",
      path: ["R2_ACCOUNT_ID"],
    })
  }
  if (
    data.R2_TEMPLATE_RELEASES_BUCKET &&
    data.R2_TEMPLATE_RELEASES_BUCKET ===
      data.R2_TEMPLATE_RELEASES_STAGING_BUCKET
  ) {
    ctx.addIssue({
      code: "custom",
      message: "Staging and sealed managed release buckets must be different.",
      path: ["R2_TEMPLATE_RELEASES_STAGING_BUCKET"],
    })
  }
}

export const serverSchema = z
  .object(serverInputShape)
  .superRefine((data, ctx) => {
    validateR2AvatarConfiguration(data, ctx)
    validateReleaseStorageConfiguration(data, ctx)

    const githubAppConfiguration = [
      data.GITHUB_APP_CLIENT_ID,
      data.GITHUB_APP_CLIENT_SECRET,
      data.GITHUB_APP_SLUG,
      data.GITHUB_APP_TOKEN_ENCRYPTION_KEY,
    ]
    if (
      githubAppConfiguration.some(Boolean) &&
      !githubAppConfiguration.every(Boolean)
    ) {
      ctx.addIssue({
        code: "custom",
        message:
          "GitHub App client ID, client secret, slug, and token encryption key must be configured together.",
        path: ["GITHUB_APP_CLIENT_ID"],
      })
    }

    const stripeConfiguration = [
      data.STRIPE_SECRET_KEY,
      data.STRIPE_WEBHOOK_SECRET,
      data.STRIPE_PRO_MONTHLY_PRICE_ID,
    ]
    if (
      stripeConfiguration.some(Boolean) &&
      !stripeConfiguration.every(Boolean)
    ) {
      ctx.addIssue({
        code: "custom",
        message:
          "Stripe billing is optional, but when configured it requires STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, and STRIPE_PRO_MONTHLY_PRICE_ID together.",
        path: ["STRIPE_SECRET_KEY"],
      })
    }

    validateMcpResourceUrl(data.MCP_RESOURCE_URL, data.NODE_ENV, ctx)

    if (
      Boolean(data.UPSTASH_REDIS_REST_URL) !==
      Boolean(data.UPSTASH_REDIS_REST_TOKEN)
    ) {
      ctx.addIssue({
        code: "custom",
        message:
          "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be configured together.",
        path: ["UPSTASH_REDIS_REST_URL"],
      })
    }

    // Production-only invariants. Skipped in dev/test so contributors don't
    // need a full .env to start the app. Enforced in prod because each of these
    // silently degrades to a stub (e.g. dummy `{}` DB, default localhost URL,
    // empty Resend key) that looks fine in dev and breaks in prod.
    if (data.NODE_ENV !== "production") return

    if (!data.DATABASE_URL) {
      ctx.addIssue({
        code: "custom",
        message:
          "DATABASE_URL is required in production (was optional in dev to keep onboarding simple)",
        path: ["DATABASE_URL"],
      })
    }

    // Either BETTER_AUTH_SECRET or AUTH_SECRET must hold the production
    // invariant: both names are valid. The gate looks at both, so the
    // alias works at parse time, not via a post-hoc transform.
    const secret = data.BETTER_AUTH_SECRET ?? data.AUTH_SECRET
    if (!secret || secret.length < 32) {
      ctx.addIssue({
        code: "custom",
        message:
          "BETTER_AUTH_SECRET or AUTH_SECRET (>= 32 chars) is required in production. Run: openssl rand -base64 32",
        path: ["BETTER_AUTH_SECRET"],
      })
    }

    if (data.MAIL_TRANSPORT === "resend" && !data.RESEND_API_KEY) {
      ctx.addIssue({
        code: "custom",
        message:
          "RESEND_API_KEY is required when MAIL_TRANSPORT=resend (or use MAIL_TRANSPORT=console for dev)",
        path: ["RESEND_API_KEY"],
      })
    }

    if (!data.PARENT_DOMAIN) {
      ctx.addIssue({
        code: "custom",
        message:
          "PARENT_DOMAIN is required in production for cross-subdomain cookie sharing. Set to the bare hostname (e.g. deessejs.com).",
        path: ["PARENT_DOMAIN"],
      })
    }

    // Required, not optional, in production. The playbook form shows
    // a consent checkbox, and a missing topic ID would let that
    // checkbox appear to work while recording nothing. Failing at
    // startup is louder than losing marketing opt-ins silently.
    if (!data.RESEND_PLAYBOOK_TOPIC_ID) {
      ctx.addIssue({
        code: "custom",
        message:
          "RESEND_PLAYBOOK_TOPIC_ID is required in production. Without it the consent checkbox records nothing. Create the Topic in the Resend dashboard (Audience, Topics) and set its id here.",
        path: ["RESEND_PLAYBOOK_TOPIC_ID"],
      })
    }
  })

function validateMcpResourceUrl(
  resourceUrl: string,
  nodeEnv: "development" | "test" | "production",
  ctx: z.RefinementCtx
): void {
  const resource = new URL(resourceUrl)
  if (resource.protocol !== "https:" && resource.hostname !== "localhost") {
    ctx.addIssue({
      code: "custom",
      message:
        "MCP_RESOURCE_URL must use HTTPS, except for localhost development",
      path: ["MCP_RESOURCE_URL"],
    })
  }

  if (nodeEnv === "production" && resource.protocol !== "https:") {
    ctx.addIssue({
      code: "custom",
      message: "MCP_RESOURCE_URL must use HTTPS in production",
      path: ["MCP_RESOURCE_URL"],
    })
  }
}

/**
 * Client-side env contract. Only NEXT_PUBLIC_* values, safe to bundle to the
 * browser. Values are inlined at build time by the bundler.
 *
 * Authored against `createEnv({ ...runtimeEnvStrict })`, so each key must
 * appear in the destructured literal passed by `client.ts`. Adding a key to
 * this schema without listing it in `client.ts` is a compile-time error.
 */

export const clientSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("DeesseJS"),
  NEXT_PUBLIC_APP_DESCRIPTION: z
    .string()
    .min(1)
    .default("SaaS application built with Next.js and shared UI components"),
  // Inter-app URL configuration. Server-side mirrors live in
  // serverInputShape below; the client variants carry
  // NEXT_PUBLIC_* so the bundler inlines them into the browser
  // bundle. Defaults are localhost ports per the dev convention.
  NEXT_PUBLIC_WEB_URL: canonicalUrl.default("http://localhost:3000"),
  NEXT_PUBLIC_APP_URL: canonicalUrl.default("http://localhost:3001"),
  NEXT_PUBLIC_DOCS_URL: canonicalUrl.default("http://localhost:3002"),
  NEXT_PUBLIC_API_BASE_URL: apiOrigin.default("http://localhost:3001"),
  NEXT_PUBLIC_ANALYTICS_PROVIDER: z.enum(["none", "vercel"]).default("none"),
  NEXT_PUBLIC_VERCEL_ANALYTICS_DSN: z.string().optional(),
})

export type ServerEnv = z.infer<typeof serverSchema>
export type ClientEnv = z.infer<typeof clientSchema>
