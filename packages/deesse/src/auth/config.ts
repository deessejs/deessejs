import type { BetterAuthOptions } from "better-auth"
import { APIError, createAuthMiddleware } from "better-auth/api"
import { serverEnv } from "@workspace/env/server"
import { sendAuthEmail, templates } from "@workspace/email"
import { isPersonalSubscriptionRequest } from "@workspace/core/auth/stripe/route-guard"
import { HOST_ALLOWLIST } from "@/auth/host-allowlist.js"
import { createStripePlugin } from "@/auth/stripe/config.js"

let stripePluginInstance: ReturnType<typeof createStripePlugin> | undefined

// The plugin is configured from the raw environment, which is the form Better
// Auth accepts for plugin options. The validated environment is read during
// Better Auth initialization (see trustedOrigins) and rejects an invalid value.
export function getStripePlugin(): ReturnType<typeof createStripePlugin> {
  if (stripePluginInstance === undefined) stripePluginInstance = createStripePlugin(process.env)
  return stripePluginInstance
}

/**
 * Hosts the auth handler will accept requests from. Better Auth
 * resolves the per-request origin from `x-forwarded-host` → `host`
 * → request URL, validates it against this list, and auto-adds
 * each entry to `trustedOrigins` (with both `http` and `https`
 * for localhost). Vercel preview hosts are scoped to the app, web, docs
 * and agent projects in our Vercel team. See `host-allowlist.ts` for the
 * enforced patterns.
 *
 * The list is shared with the Hono CORS layer in the API package.
 * Apex entries are load-bearing, see `host-allowlist.ts` for the
 * rationale.
 *
 * See https://better-auth.com/docs/guides/dynamic-base-url.
 */

/**
 * Log a transactional email failure. Hook your observability vendor here
 * (Sentry.captureException, metrics.increment("email_send_failure_total", {flow}),
 * structured log shipping, etc.). Kept as a thin local function so the auth
 * config stays pure and the observability layer is swappable.
 */
function logEmailFailure(flow: string, userId: string, error: string): void {
  console.error(
    `[auth] ${flow} email failed`,
    JSON.stringify({ userId, flow, error })
  )
}

// Keep Better Auth's deeply inferred literal options out of this module's
// declaration surface. The native instance is inferred from createDeesse;
// auth/types.ts exposes its native $Infer session and user shapes.
export const createAuthConfig = (): BetterAuthOptions => ({
  baseURL: {
    allowedHosts: [...HOST_ALLOWLIST],
    // Fallback used only when a direct `auth.api.X()` call doesn't forward
    // request headers and no host can be resolved from `x-forwarded-host` /
    // `host` / request URL. Production requests always arrive with a `host`
    // header (Vercel sets it), so this is never reached in normal operation.
    // It does kick in for in-process Hono requests that omit the host
    // header (e.g. tests calling `api.request("/...")` directly without
    // forwarding request context) and for misconfigured reverse proxies
    // that strip `host` upstream. See pitfalls.md §5 for the rationale.
    fallback:
      process.env.NODE_ENV === "development"
        ? "http://localhost:3000"
        : "https://app.deessejs.com",
  },
  ...(getStripePlugin()
    ? {
        hooks: {
          before: createAuthMiddleware(async (ctx) => {
            if (
              !isPersonalSubscriptionRequest(
                ctx.path,
                ctx.body?.customerType ?? ctx.query?.customerType
              )
            ) {
              return
            }

            throw new APIError("FORBIDDEN", {
              message: "DeesseJS subscriptions must be organization-scoped.",
            })
          }),
        },
      }
    : {}),
  // The secret is not passed here. Better Auth resolves BETTER_AUTH_SECRET
  // during its async initialization and rejects a missing or default value.
  // Ad-hoc extras only (staging, partner origins). Prod origins and
  // Vercel previews are auto-added via `allowedHosts` above. Gated
  // on NODE_ENV to keep the localhost defaults in .env.example from
  // leaking into prod (the same hazard pitfalls.md §2 warns about).
  // Better Auth calls this during its async initialization, so the validated
  // environment is read there and an invalid value rejects auth.$context.
  trustedOrigins: () =>
    process.env.NODE_ENV === "development"
      ? serverEnv.ALLOWED_ORIGINS
      : serverEnv.ALLOWED_ORIGINS.filter(
          (origin) => !origin.includes("localhost")
        ),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    // Email-enumeration protection: when `requireEmailVerification: true`,
    // Better Auth fabricates a synthetic user record whenever a
    // sign-up response must be indistinguishable from a duplicate
    // (and in a few other anti-enumeration paths). The synthetic
    // record is what gets returned in the JSON response, and it
    // must include the admin-plugin fields so the response shape
    // matches a real user , otherwise the client would observe a
    // missing `role` on a real account and a present `role` on a
    // synthetic one, which is itself an enumeration leak.
    //
    // The callback fires on the synthetic path only; real
    // sign-ups go through the normal create flow and do not pass
    // through this hook. Reading `user.role` on a record that
    // does not have the field would return `undefined`, not throw
    // , the failure mode this callback prevents is *response
    // shape drift*, not a runtime crash. The `id` and
    // `...coreFields` are required, `...additionalFields` lets
    // the plugin layer on top, and we set the plugin-owned
    // defaults so the synthetic record is consistent with the
    // migration backfill for ordinary users.
    customSyntheticUser: ({ coreFields, additionalFields, id }) => ({
      ...coreFields,
      role: "user",
      banned: false,
      banReason: null,
      banExpires: null,
      ...additionalFields,
      id,
    }),
    // Fire-and-forget for response latency (per Better Auth's timing-attack
    // guidance), but inspect the result asynchronously so failures are
    // observable. Do not surface to the user , forgot-password must keep
    // its "always succeed" anti-enumeration UX.
    sendResetPassword: async ({ user, url }) => {
      void sendAuthEmail({
        to: user.email,
        subject: "Reset your password",
        react: templates.ResetPassword({ url, userEmail: user.email }),
        tags: [{ name: "flow", value: "reset-password" }],
      }).then((result) => {
        if (!result.ok) logEmailFailure("reset-password", user.id, result.error)
      })
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    // Same pattern as sendResetPassword: fire-and-forget for latency, observe
    // the result asynchronously. Unlike forgot-password, this flow happens
    // post-authentication , failing here may warrant a user-visible toast
    // in the calling page (e.g. settings/email-form.tsx), but the auth
    // callback itself must not throw to keep Better Auth's contract.
    sendVerificationEmail: async ({ user, url }) => {
      void sendAuthEmail({
        to: user.email,
        subject: "Verify your email",
        react: templates.VerifyEmail({ url, userEmail: user.email }),
        tags: [{ name: "flow", value: "verify-email" }],
      }).then((result) => {
        if (!result.ok) logEmailFailure("verify-email", user.id, result.error)
      })
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
  },

  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
    // T3 previews route every worktree through localhost on a different
    // port, but browser cookies are scoped to host and path, not port.
    // Give each local worktree a separate cookie namespace. The prefix is
    // deliberately absent from non-agent development and production.
    ...(process.env.NODE_ENV === "development" &&
    /^[a-f0-9]{12}$/.test(process.env.DEV_AGENT_WORKTREE_ID ?? "")
      ? { cookiePrefix: `deessejs-${process.env.DEV_AGENT_WORKTREE_ID}` }
      : {}),
    // 1.7 moved the joins flag out of `experimental`. Behaviour matches
    // what `experimental.joins: true` did in 1.6.x , the ORM performs
    // JOIN-based hydration instead of N+1 selects. Keep off for
    // adapters that don't ship Drizzle relations, and verify the
    // generated relations cover `deviceCode ↔ user` after regeneration.
    database: {
      joins: true,
    },
    ...(process.env.PARENT_DOMAIN
      ? {
          crossSubDomainCookies: {
            enabled: true,
            domain: process.env.PARENT_DOMAIN,
          },
          defaultCookieAttributes: {
            sameSite: "none",
          },
        }
      : {}),
  },

  socialProviders: {
    ...(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
      ? {
          github: {
            clientId: process.env.GITHUB_CLIENT_ID,
            clientSecret: process.env.GITHUB_CLIENT_SECRET,
          },
        }
      : {}),
  },

  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["github"],
      allowDifferentEmails: false,
      updateUserInfoOnLink: true,
    },
  },

  // The two endpoints that read an organization by slug are disabled.
  //
  // They answer a question about an arbitrary organization, and when
  // the caller is not a member of it, they clear the session's active
  // organization before refusing. That is a state change performed by a
  // GET, and the origin check does not cover GET, so a third-party page
  // can cause a signed-in user's active organization to be cleared by
  // navigating to one of them. HTTP requires a GET to be safe.
  //
  // The application's own organization procedures answer the same
  // question, for the same slug, with the caller's membership and role
  // checked and with no effect on the session.
  //
  // The create endpoint is disabled because direct requests would bypass
  // the application's marker-protected provisioning operation. The
  // provisioning procedure accepts a proposed slug, validates it, retries
  // collisions, and passes the pending operation marker to the plugin.
  //
  // The server-side call the procedure makes is not affected:
  // `disabledPaths` is applied by the request router, and the call
  // reaches the endpoint's function directly.
  disabledPaths: [
    "/organization/get-organization",
    "/organization/get-full-organization",
    "/organization/create",
    "/organization/list-invitations",
  ],
})
