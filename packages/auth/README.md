# `@workspace/auth`

The authentication layer of DeesseJS: one Better Auth instance, five plugins, and the rules that decide who may do what.

## What's included

- **`auth`**: the configured Better Auth instance, the single source of truth for authentication
- **Five plugins**: device authorization, bearer, admin, organization, and the Next.js cookie integration
- **`isHostAllowed`**: the host allowlist, shared with the CORS layer of the API
- **The organization policy**: the name and slug validation, and the reserved slug set
- **The invitation delivery**: delegated to `@workspace/email`
- **Branded session types**: `SessionId` and `SessionToken`, so the two are not interchangeable at compile time

## The plugins

| Plugin | What it adds |
|---|---|
| `deviceAuthorization` | The device code flow the CLI uses to log in a machine |
| `bearer` | Session resolution from an `Authorization: Bearer` header, for a stateless client |
| `admin` | The `role`, `banned`, `banReason` and `banExpires` columns, and the `/admin` gate |
| `organization` | Organizations, members and invitations, configured in `src/organization/plugin.ts` |
| `nextCookies` | The Next.js cookie integration, always last in the list |

## Usage

Serve the handler from the API:

```ts
import { auth } from "@workspace/auth"

api.on(["POST", "GET"], "/auth/*", (c) => auth.handler(c.req.raw))
```

Resolve a session inside server-side code in `packages/api`:

```ts
import { auth } from "@workspace/auth"

const session = await auth.api.getSession({ headers })
```

Application workspaces must not import the runtime `auth` instance or call `auth.api.*`; use the app-owned auth client or an HTTP request to the endpoint exposed by `packages/api`. This server example is for the server boundary, not application code.

Build the browser client in the application. The base path must match the Hono mount; use the shared constant instead of Better Auth's default path:

```ts
import { createAuthClient } from "better-auth/react"
import { clientEnv } from "@workspace/env/client"
import { API_AUTH_PATH } from "@workspace/api/base-path"
import "./fetch-auth-interceptor"

export const authClient = createAuthClient({
  baseURL: clientEnv.NEXT_PUBLIC_APP_URL,
  basePath: API_AUTH_PATH,
})
```

The authenticated app also imports its preview interceptor so auth requests on Vercel preview deployments stay on the preview origin. `apps/app/lib/auth-client.ts` contains the configured Better Auth client and plugins; app browser call sites must use the wrapper in `apps/app/lib/client.ts` as `client.auth.*`, not import this implementation directly.

## Exports

| Export | Import path | Contents |
|---|---|---|
| `.` | `@workspace/auth` | The `auth` instance, and the `User`, `Session` and `AuthSession` types |
| `./host-allowlist` | `@workspace/auth/host-allowlist` | `HOST_ALLOWLIST`, `isHostAllowed()` |
| `./organization/policy` | `@workspace/auth/organization/policy` | The name and slug validation |
| `./organization/invitation` | `@workspace/auth/organization/invitation` | The invitation delivery |
| `./types` | `@workspace/auth/types` | The branded session identifiers |
| `./deesse-provider` | `@workspace/auth/deesse-provider` | Opt-in Better Auth OIDC integration for Deesse accounts |

## Sign in with Deesse

`deesseProvider` composes the pinned Better Auth Generic OAuth/OIDC plugin into
an existing server configuration. It pins discovery to the canonical Deesse
issuer and checks the verified ID token's issuer against that fixed value. It
requests only `openid email`, maps only the verified account email, and rejects
linking a Deesse identity to an existing account. Existing configuration and
user-info validators are preserved. Nothing changes for applications that do
not call it.

This integration does not change account-linking settings. On consumer hosts
whose Better Auth version supports it, including the Starter's 1.7.29 runtime,
set `account.accountLinking.disableImplicitLinking: true` and do not add
`deesse` to `trustedProviders`. Better Auth 1.7.25 does not support that option;
the provider-scoped validator here independently rejects the `link-account`
action without changing global settings.

```ts
import { betterAuth } from "better-auth"
import { deesseProvider } from "@workspace/auth/deesse-provider"

const authOptions = deesseProvider(existingAuthOptions, {
  clientId: providerClientId,
  clientSecret: providerClientSecret,
})
export const auth = betterAuth(authOptions)
```

`clientSecret` may be omitted only for a public client; credentials are supplied
by the consuming server and are never included in this package.

The provider-side issuer must allow the `email` scope and disclose verified
email to the user on its existing consent screen before this integration can
work. The current Deesse provider configuration does not yet include `email`;
this package change does not alter provider scopes, disclosure, registrations,
or production settings. Configure credentials and an exact callback URI through
the provider's approved client setup process. No mailbox access is requested.

## Commands

```bash
pnpm auth:generate   # regenerate the Drizzle schema in packages/database
pnpm test            # email flows, providers, session, organization
pnpm test:run
pnpm test:coverage
pnpm build
pnpm typecheck
pnpm lint
```

## Notes

- The base path is `/api/v1/auth`, and it has to match the mount of `@workspace/api`. The value is duplicated on purpose, because the API depends on this package and importing it back would create a cycle. Change both sides together.
- The email callbacks never throw. They dispatch the mail and report a failure through `logEmailFailure`, so a mail transport outage never breaks the request that triggered it.
- A synthetic sign-up response carries the admin fields, so the presence of `role` on a response does not become an account-enumeration signal.
- The schema in `packages/database/src/schema/auth.ts` is generated. Never edit it by hand.

## Related

- **Uses**: [`@workspace/database`](../database/README.md), [`@workspace/email`](../email/README.md), [`@workspace/env`](../env/README.md)
- **Used by**: [`@workspace/api`](../api/README.md), [`apps/app`](../../apps/app/README.md)

The conventions of this package are in [AGENTS.md](AGENTS.md).
