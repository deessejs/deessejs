# API source map

This directory implements the DeesseJS HTTP API and its typed procedures. For package conventions and exports, see the [API package guide](../README.md).

## Directories and entry points

| Path | Responsibility |
| --- | --- |
| `index.ts` | Creates the Hono app, installs shared middleware, mounts HTTP routes and oRPC, and exports the app and router. |
| `host.ts` | Composes outer Hono middleware and Deesse mounts, then forwards product traffic once to the based app. |
| `client/` | Browser client factory for the typed oRPC API. |
| `constants/` | API path constants, logger setup, and version values. `base-path.ts` owns the API prefix and derived paths. |
| `cache.ts` | Composes the core cache capability with API structured logging. It does not own cache client implementation. |
| `http/` | Hono environment, middleware, direct HTTP routes, and the Hono to oRPC mount. |
| `orpc/` | Shared procedure context, router composition, and typed route handlers. Reusable oRPC middleware implementations live in `orpc/middleware/`. |
| `orpc/routes/admin/` | Admin block and template management and publication procedures. |
| `orpc/routes/organization/` | Organization membership, template, and block procedures. |
| `orpc/routes/template/` | Public template catalog procedures. |
| `orpc/routes/managed/` | Managed database and release procedures. |
| `http/routes/blog.ts` | Direct Hono blog endpoint, outside the oRPC router. |

Domain operations and provider implementations live in their owning workspaces, including `@workspace/core`, `@workspace/cache`, and `@workspace/storage`. The API calls Core operations for persisted product data and does not import `@workspace/database`. Session checks, permissions, wire error mapping, and HTTP behavior stay here.

## Request and procedure path

`host.ts` creates an unbased outer Hono application with request ID, security headers, CORS, and logging. Deesse receives full `API_AUTH_PATH` and `API_RPC_PATH` paths. The auth path is handled by the single Core Better Auth runtime; the RPC handler forwards once into the product app. `index.ts` creates that app under `API_BASE_PATH` and owns all product HTTP and oRPC routes. The consuming application exposes the host through the Next catch-all.

Requests under `/rpc/*` pass through session middleware and `http/mount-rpc.ts`, then reach the router assembled in `orpc/routes/app-router.ts`. The mount builds shared context from the request headers, session, user, and request ID. `orpc/base.ts` supplies the common procedure base; route handlers add request validation, authorization, domain calls, and error mapping.

## Adding or changing an endpoint

- Add an oRPC operation to the context module in `orpc/routes/` and register its router in `orpc/routes/app-router.ts`. Public catalog procedures belong in `template/`; organization-owned templates belong in `organization/`; admin procedures belong in `admin/`. Managed database and release procedures belong in `managed/`.
- Add a direct HTTP route only when it needs a non-oRPC shape or behavior. Register it under `http/routes/` and mount it in `http/routes/http.ts`.
- Put client-visible request and response shapes in `packages/contracts`; use those shared schemas in the API and clients.
- Keep session, organization membership, and role enforcement at the API request boundary. Core domain operations must not import `@workspace/api` or decide transport behavior.
- Use `constants/base-path.ts` for API paths. Hono route patterns stay relative to the configured base path.

## Conventions and checks

- The package uses ESM and source-relative imports include `.js` extensions.
- Run package checks from the repository root with `pnpm --filter @workspace/api lint`, `pnpm --filter @workspace/api typecheck`, or `pnpm --filter @workspace/api test:run`.

## Related guides

- [API package guide](../README.md)
- [Core package guide](../../core/README.md)
- [Contracts package guide](../../contracts/README.md)
- [Core auth guide](../../core/AUTH.md)
- [Database package guide](../../database/README.md)
