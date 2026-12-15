# deesse

DeesseJS core and its typed React client, with a bounded PostgreSQL runtime. It is not yet a complete V1 framework.

## Executable runtime slice

`createDeesse()` validates plugin IDs and dependency edges, orders root-level plugins, and invokes each handler once during composition. It creates Better Auth from one ordered native plugin list, the typed auth options, and the supplied database adapter, composes application and plugin routers, and exposes a Hono Fetch handler. Deesse plugin contributions are first, followed by native plugins enabled through typed auth fields (`jwt`, paired `mcp`/CIMD, device authorization, bearer, and opt-in `apiKey`). Duplicate Better Auth plugin IDs fail during composition. The optional Deesse Admin behavior is contributed only by explicitly selecting `deesse/plugins/admin`'s `admin()` plugin. Setting `auth.nextCookies: true` appends Better Auth's native `nextCookies()` as the final plugin; generic composition does not add it. `paths.apiPrefix` derives auth and RPC mounts as `/auth` and `/rpc`; the default prefix remains `/api`. Each HTTP RPC request resolves its Better Auth session and passes the actual request, headers, user, and session into the oRPC context. The composed router remains internal and is the single source for HTTP dispatch and direct server calls. No migration or database write is performed during startup.

Set `publicOrigin` or a server environment origin, and `paths: { apiPrefix }`, on `createDeesse()` to resolve one stable issuer and derive the auth and RPC mounts. An explicit `publicOrigin` wins; otherwise the framework reads `API_BASE_URL` and then `DEESSE_PUBLIC_ORIGIN`. `API_BASE_URL` is supported for first-party product compatibility, while standalone applications can use `DEESSE_PUBLIC_ORIGIN`. When JWT is enabled and neither source provides an origin, construction fails and names the supported sources, unless an explicit `jwt.issuer` is set instead. For the product's `/api/v1` prefix, the auth mount is `/api/v1/auth`; `runtime.issuer` is the configured public origin plus that resolved path. The issuer is built from trusted construction-time configuration, never request headers. Existing explicit `paths.auth` and `paths.rpc` overrides remain supported and validated. For a custom auth path, provide a matching Better Auth `baseURL`; an origin-only URL uses the configured path, while a URL with a path must match the auth mount. Pass the same `paths` option to `createClient()` so the Better Auth and oRPC clients use matching endpoints. Paths must be absolute URL pathnames with no trailing slash, query, or fragment, and the auth and RPC paths cannot overlap.

`createDeesse()` always composes its own Better Auth instance from the `auth` options, so `runtime.auth` has the framework-composed type. The former `authInstance` option is removed: passing it is a type error. An application can still construct its own Better Auth instance with `betterAuth()` for its own use; Deesse does not read, validate, or share it.

### Typed native auth options

The framework's first party option names are typed directly on `auth`. The names `jwt`, `mcp`, `deviceAuthorization`, `bearer`, and `apiKey` do not collide with the installed Better Auth 1.7.25 `BetterAuthOptions`; native Better Auth continues to own `session`. The `plugins` option is not accepted on `auth`: Better Auth plugins enter through framework plugins in the root `plugins` list, such as `organization()` and `admin()`. Omit an option to leave its plugin out. JWT is not installed by generic framework defaults: it creates JWT/JWKS behavior and is added only when `auth.jwt` is explicitly supplied. MCP also requires an explicit JWT option and a canonical issuer, supplied by `publicOrigin`, `API_BASE_URL`, `DEESSE_PUBLIC_ORIGIN`, or an explicit matching `jwt.issuer`; composition fails when none is present. The first party runtime sets the issuer from its trusted API origin and the actual resolved auth path, while preserving the existing JWT header policy. `mcp` contains both the native MCP options and required CIMD configuration, so MCP and CIMD are enabled together or both omitted. The plugin order is framework plugin contributions first, in list order, then typed fields (JWT, MCP followed by CIMD, device authorization, bearer, API key). Setting `auth.nextCookies: true` appends `nextCookies()` as the final native plugin.

```ts
import { createDeesse, type DatabaseAdapter, type DeesseBetterAuthOptions } from "deesse"

declare const database: DatabaseAdapter
const auth = {
  baseURL: "https://api.example.com",
  secret: process.env.BETTER_AUTH_SECRET!,
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
  jwt: { disableSettingJwtHeader: true },
  deviceAuthorization: { verificationUri: "/device" },
  bearer: {},
} satisfies DeesseBetterAuthOptions

export const runtime = createDeesse({
  database,
  auth,
  publicOrigin: "https://api.example.com",
  paths: { apiPrefix: "/api/v1" },
})
export const issuer = runtime.issuer
```

**Public origin setup.** The minimal env-only setup sets `DEESSE_PUBLIC_ORIGIN=https://api.example.com` in the server environment and omits `publicOrigin`. The variable must be an HTTP or HTTPS origin with no credentials, path, query, or fragment; any other value fails construction. It is read on the server only and is never inferred from a request. First-party deployments can continue to use their existing `API_BASE_URL` setting, which the framework reads first.

This non-Next configuration installs JWT, device authorization, and bearer. It has no MCP/CIMD, API-key, Admin, or `nextCookies` plugin. The session cookie remains Better Auth's normal session cookie; JWT is separate and does not replace that session. Admin is not an auth default: it appears only when the explicit Deesse `admin()` plugin is selected.

For MCP, provide Better Auth's required resource and the fitted application login/consent paths plus the CIMD fetch transport. The two native plugins are then installed together:

```ts
import { fetchClientMetadataResource } from "@better-auth/cimd/node"
import { nextCookies } from "better-auth/next-js"
import { admin as deesseAdmin } from "deesse/plugins/admin"
import { toNextJsHandler } from "deesse/next"
import { createDeesse } from "deesse"
import type { DatabaseAdapter, DeesseBetterAuthOptions } from "deesse"

declare const database: DatabaseAdapter
const auth = {
  baseURL: "https://api.example.com",
  secret: process.env.BETTER_AUTH_SECRET!,
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
  jwt: { disableSettingJwtHeader: true },
  mcp: {
    options: {
      resource: "https://api.example.com/api/v1/mcp",
      loginPage: "/oauth/login",
      consentPage: "/oauth/consent",
      allowPublicClientPrelogin: true,
      scopes: ["openid", "profile", "offline_access", "templates:read", "organizations:read"],
      refreshTokenReuseInterval: 0,
    },
    cimd: { fetchClientMetadataResource, metadataProfile: "mcp-2026-07-28" },
  },
  plugins: [nextCookies()],
} satisfies DeesseBetterAuthOptions

export const runtime = createDeesse({
  database,
  auth,
  publicOrigin: "https://api.example.com",
  paths: { apiPrefix: "/api/v1" },
  plugins: [deesseAdmin({ defaultRole: "user", adminRoles: ["admin"] })],
})
export const { GET, POST } = toNextJsHandler(runtime)
```

This Next composition uses the same `createDeesse()` entry and explicitly constructs `nextCookies()` as the final native plugin. The actual product also opts into the Deesse Admin plugin once; its 14 Next page registrations and authorization remain app-owned. API-key support is an optional native `BetterAuthPlugin` at `auth.apiKey`, not a default. Configure the official plugin with session impersonation disabled and rate limiting enabled, and generate/apply its `apikey` schema migration before opting in. The framework package does not depend on `@better-auth/api-key`; a consumer that opts in adds its chosen official plugin dependency directly. The product runtime does not opt in.

To retain an application's Hono middleware, CORS, error handling, and request context, call `deesse.mount(app, { context })` on the host Hono app after registering its middleware. This registers the same auth and RPC handlers directly on the host without rewriting request URLs. The optional `paths` override lets an existing host provide its full auth and RPC path constants at mount time. The optional `context` callback can return host values such as a request ID; they are available to RPC procedures under `context.host`.

When a host already owns the product oRPC router but Deesse must register the configured RPC path, pass `rpcHandler` to `mount`. Deesse registers that path and delegates the request to the supplied Hono handler once. The host can then preserve its router, product middleware, and session resolution. Use `rpc: false` only when the RPC path should not be registered by Deesse. The standalone `deesse.handler` remains available for applications that want the framework-owned Fetch handler.

Server code can call the composed procedures directly through `deesse.api`. Better Auth resolves the session and user from headers supplied for each call:

```ts
import { headers } from "next/headers"

const posts = await deesse.api.blog.published.list({
  input: { limit: 10 },
  headers: await headers(),
})
```

`headers` accepts the standard Fetch `HeadersInit` forms. Pass `request` too when the originating `Request` is available. HTTP-dispatched procedures always receive the actual incoming request; direct calls without one receive `context.request === undefined`. Direct calls do not accept user or session overrides.

`deesse/next` exports `toNextJsHandler(instance)` as a Hono Vercel/Next host bridge. `deesse/react` creates a Better Auth React client and an oRPC client over HTTP with the same `/api/auth` and `/api/rpc` paths. A client uses one explicit options object: `createClient({ server: deesseServer<typeof deesse>(), auth: { plugins: [...] } })`. `deesseServer<typeof deesse>()` carries the internal composed router type through a type-only reference; the server instance does not expose `api.router`. The `server` field is separate from Better Auth's client options, and it is removed before Better Auth client construction. Apps without extra auth fields can omit `auth` entirely; they do not need `inferAdditionalFields`. Better Auth client plugins retain their own inferred methods and session/user types through the nested `auth.plugins` option of `createClient` (client-only; server plugins are never configured there). Use Better Auth helpers for genuinely configured extra auth fields, and pair custom auth endpoints with Better Auth client plugins carrying `$InferServerPlugin`. The compile-time fixtures assert exact oRPC procedure input/output types, direct server API calls, and Better Auth plugin method/session types from the same client call.

`createPluginApi(schema)` creates an oRPC builder whose request context uses the stable Deesse database service and standard request-scoped auth fields. The schema argument infers the plugin's model operations without rebuilding the context type in the host app.

Runtime tests use Better Auth's in-memory adapter only as an isolated test double for composition and host behavior. The PostgreSQL adapter integration suite uses a real PostgreSQL URL, and proves the operations, transactions, auth persistence and session flow described below when run with the CI PostgreSQL service.

## Bounded database type contract

The revised RFC's V1 schema and service contract is represented in public types. `DeesseDatabaseSchema` models named models, typed fields, static defaults, nullability, uniqueness, and indexes. `DeesseModelRow` maps schema fields to row values and adds the generated string `id`. `DeesseDatabaseService` types `findById`, bounded `findMany` with equality and `in` filters plus ordering, `insert`, `updateById`, `deleteById`, and a transaction-scoped service without nested transactions. Results include the RFC's typed `NOT_FOUND` outcome and the declared conflict, unsupported-capability, and infrastructure categories. JSON fields accept JSON values only.

Plugin schema contributions are merged with the adapter schema in the inferred instance service type. The compile-time fixture exercises adapter-owned and plugin-owned models through that composed type, and rejects unknown models, fields, query values, invalid limits, and invalid writes. `DatabaseAdapter` pairs the portable service with Better Auth's official database-adapter option type. The portable service does not expose a provider client.

`@deessejs/drizzle-adapter` implements the bounded PostgreSQL service using an app-owned postgres-js Drizzle client and derives Better Auth's official Drizzle adapter from that same client. It implements the declared CRUD/query and transaction behavior, and has a real PostgreSQL integration suite. The schema generator invokes plugin handlers and emits a Deesse-owned Drizzle schema without database access. In a consuming application, Better Auth's CLI remains authoritative for auth schema output, and the application runs its own Drizzle Kit migration workflow. Server startup performs schema registration only, never DDL.

The adapter's PostgreSQL schemas and migrations used by its integration tests are isolated under `apps/deesse-drizzle-adapter/tests/fixtures`. They do not participate in the monorepo product database schema or migrations. Applications own their postgres-js client and pool lifecycle and pass their configured Drizzle database to the adapter.

## Type model boundaries

Compile-time assertions preserve `DeesseConfig` and direct `createDeesse({ database, auth, api, plugins })` inference, including optional API/plugins, Zod raw versus parsed args, no-config plugins, router input/output, Better Auth plugin types, the exact instance shape, and the standalone `DeessePluginContributionRegistry<TPlugins>`. The registry is type-only and is not a runtime registry or a property on `DeesseInstance`.

The oRPC request context type includes the stable database service, an optional request, headers, user, and session. HTTP calls always carry their actual request; direct calls may omit it and resolve auth per invocation from their supplied headers. Plugin auth schema contributions are collected in the type-only contribution registry. Extension values are checked manually with `PluginExtension`; `requires` does not infer provider-to-consumer extension validation. Runtime dependency ordering and missing/cycle/duplicate checks are implemented, but schema conflict and provider extension compatibility checks are not. The app supplies Better Auth client plugins when it constructs the React client; they are not automatically derived from server contributions. The contribution registry remains type-only and is not exposed on `DeesseInstance`.

The package build emits declarations and typechecks consumer fixtures through the public `deesse`, `deesse/react`, `deesse/next`, `deesse/plugins/blog`, `deesse/plugins/blog/admin`, `deesse/plugins/admin`, and `deesse/plugins/admin/next` exports. React, React DOM, Next.js, and `@deessejs/ui` are optional peers used only by the corresponding client and UI subpaths. Applications that use only Deesse core or server plugins do not need them. The database adapter integration requires a real PostgreSQL service and is exercised in CI. This slice supports postgres-js only, the bounded plugin-declared schema and operations above, and the current installed compatibility baseline. It does not implement general collections or relationship behavior, node-postgres or other dialects, public blog rendering, a production example application, or the rest of V1. Runtime detection of incompatible schemas is limited to registration and operation validation; migration review and application remain explicit operator steps.

## Blog plugin

`deesse/plugins/blog` exports only the database-backed Blog plugin. Its optional React page definition is available from `deesse/plugins/blog/admin`. Compose the Blog plugin and its Admin page registration explicitly in an application that opts in to a dashboard:

```tsx
import { admin } from "deesse/plugins/admin"
import { blogPlugin } from "deesse/plugins/blog"
import { blogAdminPages } from "deesse/plugins/blog/admin"

plugins: [blogPlugin(), admin({ pages: [...blogAdminPages] })]
```

`admin({ pages })` is opt-in and adds the Better Auth Admin plugin plus a default Overview page. Page paths support `:parameter` segments, which are passed to the registered component as `params`. `createAdminPages()` prepares the same registered page model for applications that supply their own page components. `deesse/plugins/admin/next` exports the Next.js `AdminPage`, and `deesse/plugins/admin/styles.css` registers its Tailwind utility usage. The Blog plugin stores Markdown source in one `posts` model, exposes published reads and administrator-only management procedures at `client.api.blog`, and contributes one page at `/admin/blog` through the optional subpath. The host owns schema generation and migrations. The plugin never runs DDL during runtime composition. `deesse/plugins/blog` has no React or Next.js runtime import.

Blog management list queries accept a bounded `limit` from 1 through 99 and a non-negative safe-integer `offset`. They return `{ posts, offset, nextOffset }`, where `nextOffset` is `null` when no next page exists. The Admin page uses 50 posts per page and previous/next navigation. The underlying database query remains capped at 100 rows because the API fetches one extra row to determine whether another page is available.

Install the optional peers only when using the React or Admin UI subpaths:

```sh
pnpm add react react-dom next @deessejs/ui
```

Mount the Admin renderer from a Next.js App Router catch-all Server Component. By default it reads the session from the runtime. An existing app can supply its HTTP session reader, exact role predicate, layout, and registered pages while Deesse handles the Admin route and access decision:

```tsx
import { AdminPage } from "deesse/plugins/admin/next"
import { adminPages } from "@/lib/admin-pages"
import { getServerSession } from "@/lib/auth-http"
import { AdminLayout } from "@/components/admin-layout"

export default async function AdminRoute({
  params,
}: {
  params: Promise<{ slug?: string[] }>
}) {
  const { slug } = await params
  return (
    <AdminPage
      pages={adminPages}
      getSession={getServerSession}
      isAdmin={(user) => user.role === "admin"}
      path={slug?.join("/") ?? ""}
      signInPath="/login"
      forbidden="not-found"
      renderLayout={({ children }) => <AdminLayout>{children}</AdminLayout>}
    />
  )
}
```

The app's Tailwind v4 stylesheet registers both UI packages' component sources:

```css
@import "tailwindcss";
@import "@deessejs/ui/tailwind.css";
@import "deesse/plugins/admin/styles.css";
```

Feature plugins own and export their page definitions. The application statically imports those definitions and passes the complete list to `admin({ pages })`; the Admin plugin does not discover or aggregate pages automatically. To add another administrator, run Better Auth's `create-admin` command using the app's generated auth config and migrated database:

```sh
pnpm exec auth create-admin --config ./path/to/auth.config.ts --email admin@example.com --name "Admin" --role admin
```

Admin page definitions are part of Deesse's registered plugin model. Applications can provide the page list, session reader, role predicate, and product layout without changing the product route owner.
