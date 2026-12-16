<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes. APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# apps/app

You own the authenticated product: the dashboard, the account settings, the administration area and every screen behind the login. This is the surface a signed-in user touches, so a change here is a change to the product itself.

The [root guide](../../AGENTS.md) holds the rules that cut across every workspace: the API path, the auth base path, the wire contracts, the research protocol and the git workflow. Read it when your change touches one of them, not before every edit.

## Key files

| File | Owns |
|---|---|
| `proxy.ts` | The request guard. Protected prefixes, auth prefixes, the session lookup and the email-verification check. |
| `lib/settings-paths.ts` | The account settings routes and `SETTINGS_PREFIX`, the constant the proxy imports. |
| `lib/client.ts` | The browser facade, with Better Auth under `client.auth` and oRPC under `client.rpc`. |
| `lib/auth-client.ts` | The Better Auth browser client and its plugins, used by the facade. |
| `lib/fetch-auth-interceptor.ts` | Attaches the session to the outgoing calls. |
| `lib/orpc.ts` | The typed oRPC client pointed at the API base path. A server module. |
| `lib/orpc-browser.ts` | The browser oRPC client used by the facade. |
| `lib/workspace-paths.ts` | The workspace paths, and the organizations page's path. |
| `lib/workspace-organization.ts` | The organization a workspace page belongs to, read once per request. |
| `lib/admin-auth.ts` | The `role` check behind the `/admin` area. |
| `next.config.ts` | App configuration, including the public project schema rewrite to the API package. |
| `app/api/[[...route]]/route.ts` | The catch-all that exposes the API under the active base path. |
| `components/` | Rendering only: the auth forms, the settings panels, the sidebars, the providers. A component never calls a service. |
| `app/**/` route-local modules | Orchestration beside the route that uses it: a route-local client module calls the browser client, the query hooks and the navigation-bound calls, then passes data and callbacks down as typed props to `components/`. Helpers shared by several routes live in `lib/`. |

## Routes

Two route groups, and the difference matters:

- `(protected)` holds the workspace, `/home`, `/organizations`, `/account/settings` and `/admin`.
- `(unprotected)` holds the auth screens: login, signup, forgot password, reset password, verify email, and `/device`.

Inside `(protected)`, the workspace is a group of its own: `(workspace)/[organization_slug]/*` owns the organization tree, and the group's layout is the chrome the workspace pages share. The other surfaces own a URL segment of their own, because a route group is transparent: a group named `(account)` would have moved the account settings to `/settings/*`.

`/home` is the entry point. It resolves to the caller's active organization, or to `/organizations`, and it carries the query string across the hop. The organizations page never repairs the caller's selection by itself: the caller picks, and the pick calls the endpoint that owns that write.

`/device` is the approval view used by the CLI device flow. It is deliberately absent from the auth prefixes in the proxy, so an authenticated user landing there from the CLI sees the approve and deny actions instead of being bounced to `/home`.

## Invariants

- **The guard is `proxy.ts`, not `middleware.ts`.** Next.js 16 renamed it, and a proxy file cannot declare a route segment runtime.
- **The proxy never imports Better Auth.** It resolves the session over HTTP through `API_AUTH_PATH/get-session`, using `API_AUTH_PATH` from `@workspace/api/base-path` so the route follows the server mount. The current value is `/api/v1/auth`. This avoids loading the Drizzle adapter and `postgres` into the Next.js proxy bundle.
- **The settings paths live in `settings-paths.ts`,** never in the proxy matcher. The proxy imports `SETTINGS_PREFIX` from there.
- **The proxy classifies a path, it does not match a list.** The workspace tree's first segment is not known in advance, so the matcher is a regular expression and the function decides what a path is: a first segment the application owns is an application route, any other first segment is an organization slug and is protected, and a path with a file extension is a file and is never gated. The reserved slug set tells the proxy which segments the application owns.
- **The proxy reads the session on every request,** with `cache: "no-store"`. A cached session turns the gate into a stale decision.
- **The session payload shape is `{ session, user }` at the top level.** An earlier revision assumed `session.user`, which silently disabled the email-verification check on every protected route because the property was always undefined.
- **App code talks to auth and data through clients.** Browser components use `lib/client.ts`, which composes the Better Auth client at `client.auth` and the oRPC client at `client.rpc`; each retains its own transport. Server code uses `lib/orpc.ts` for typed API calls. Never import the `@workspace/deesse` runtime or `db` / tables from `@workspace/database` in an application. A server component that needs auth state must call the HTTP endpoint through an app-owned server client and forward the request headers. Put client-safe shared types in `@workspace/contracts`; direct type-only service imports require a concrete reason and must not import runtime code.
- **The wrapper is the browser call-site API.** Components and hooks must import `client` from `@/lib/client` and use `client.auth.*` or `client.rpc.*`. Do not import `@/lib/auth-client` or `@/lib/orpc-browser` in product call sites. Those modules are implementation details used by the wrapper; transport tests may import them directly. Server modules continue using `@/lib/orpc` and must not import the browser wrapper.
- Admin pages are registered with Deesse's Admin plugin model under `lib/admin-pages.ts`. The optional catch-all route delegates session and administrator checks to Deesse, then renders the existing product shell. Keep every supported Admin page in the registered page model.

## Commands

```bash
pnpm dev                    # next dev, port 3000
pnpm test                   # vitest
pnpm test:run               # vitest run
pnpm typecheck
pnpm lint
```

The tests live in `tests/`: `proxy.test.ts` covers the guard, `settings-paths.test.ts` covers the route constants, `cors-preflight.test.ts` covers the preflight the catch-all has to answer.

## Conventions

- Server components by default. `"use client"` only where interaction demands it.
- Forms use `@tanstack/react-form` and Zod. Keep validation schemas next to the form or in `components/auth/schemas.ts` when they are shared. The admin and organization template creation dialogs intentionally retain React Hook Form because their dynamic fields and watched category state are self-contained and do not currently benefit from shared TanStack form logic. `apps/web` continues to use React Hook Form.
- The design system comes from `@workspace/ui`. Reference semantic tokens, never raw colors.
- Redirect targets that come from a query parameter or an OAuth callback go through `safeRedirect` from `@workspace/utils`.

## Render layer boundary

`components/` renders only. It may hold local interaction state, typed props and callbacks, and local form state. A component must not reach, directly or through a helper, the product API, auth, the database, `@orpc/*`, the Better Auth runtime clients, `@tanstack/react-query`, `fetch()`, `XMLHttpRequest`, `sendBeacon`, a network client library (`axios`, `ky`, `swr`, `ws`), the app service client modules, or `next/headers`. A component must not import a `"use server"` module or declare an inline server action: marketing forms and mutations that call a server action stay in the route module that renders them. Pages, layouts, route handlers and the route-local modules beside them call services and pass the results down. `scripts/check-render-layer-boundary.mjs` checks the families listed above in CI, following the runtime import graph; it is not a complete proof of the rule (its exact coverage is defined by the script and its fixtures), and reviewers must still judge indirection it cannot resolve. A type-only import is allowed and is reported. A component in `components/` must not be named `Page` or end with `Page`: a page screen belongs to its Next.js route. The `project/no-page-named-component` oxlint rule enforces this through `pnpm lint`. Types and non-component functions are not checked.

## Hooks and effects

- Project-defined hooks belong under `apps/app/hooks/`, grouped into feature subdirectories when useful. Keep data orchestration and browser subscriptions out of page and component modules.
- Components and pages must not call React `useEffect` or `useLayoutEffect` directly. Put necessary external synchronization in a purpose-specific hook under `hooks/`, with explicit inputs and symmetric cleanup. Prefer render-time derivation, event handlers, and query/store APIs when they express the behavior directly.
- Package-owned hooks stay in their owning package. Do not move third-party hooks into this app.
- The Oxlint effect boundary resolves React named, default, and namespace imports, local identifier aliases, and literal computed members such as `React["useEffect"]`. Dynamically computed members and re-exported bindings need project-wide symbol analysis, which this local syntax rule does not perform. Do not use those indirections to hide effects.

## Related guides

- [Root guide](../../AGENTS.md)
- [packages/core](../../packages/core/AGENTS.md)
- [packages/api](../../packages/api/AGENTS.md)
- [packages/ui](../../packages/ui/AGENTS.md)
- [packages/utils](../../packages/utils/AGENTS.md)
