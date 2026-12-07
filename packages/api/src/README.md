# API source map

This directory implements the DeesseJS HTTP API and its typed procedures. For the package's public exports and package-level conventions, see the [API package guide](../README.md).

## Directories and entry points

| Path | Responsibility |
| --- | --- |
| `index.ts` | Creates the Hono app, applies shared middleware, mounts direct HTTP routes and oRPC, and exports the app, router, and path constants. |
| `client/` | Browser client factory for the typed oRPC API, with the API URL based on the page origin by default. |
| `constants/` | API path constants, logger setup, and version values. `base-path.ts` is the source of the API prefix and derived paths. |
| `adapters/` | API-side provider integrations and composition, including cache/rate-limit composition, GitHub, GitHub App, managed database, managed release storage, template repository acquisition, and template registry enrichment. |
| `core/` | Remaining avatar upload lifecycle and storage, and template repository preview operations. Avatar image validation and normalization, template image lifecycle/reference management, feature flags, organization membership/provisioning, project inquiry email orchestration, managed release operations, template deletion/publication checks, and pure template repository URL parsing live in `@workspace/core`; HTTP, oRPC, session and contract adapters stay here. |
| `http/` | Hono environment, middleware, direct HTTP route mounts, and the adapter that connects Hono requests to oRPC. `http/index.ts` is the barrel for this layer. |
| `orpc/` | Shared procedure context and middleware, router composition, and typed procedure implementations. |
| `templates.ts`, `templates-images.ts`, `templates-labels.ts` | Curated template registry rows and template label/image exports used by API features. |

## Request and procedure path

`index.ts` creates the Hono application with `API_BASE_PATH`, installs request-wide middleware, and calls `mountHttp` and `mountRpc`. The application mount in the consuming app exposes this API. Direct Hono routes are registered relative to the base path in `http/routes/`; for example, `/health` is served under the API prefix.

Requests to `/rpc/*` pass through the session middleware and are handled by `http/mount-rpc.ts`. That mount uses `orpc/routes/app-router.ts` to connect procedure groups and builds their shared context from the request headers, session, user, and request ID. `orpc/base.ts` provides the shared base procedure; the middleware and route modules add the relevant behavior and operations.

## Adding or changing an endpoint

- Add a typed operation in the relevant `orpc/routes/` module and include its router in `orpc/routes/app-router.ts`. Keep shared procedure context and middleware in the existing `orpc/` modules.
- Add a direct HTTP route only when it needs a non-oRPC HTTP shape or behavior. Register it in an existing module under `http/routes/` or a focused route module, then mount it from `http/routes/http.ts`.
- Define or update client-visible request and response shapes in `packages/contracts`. Import the shared contract in the API and its consumers rather than duplicating the wire shape.
- Use the path constants from `constants/base-path.ts`; Hono route patterns are relative to the configured base path.
- If a route needs session data, check the session middleware mounts in `index.ts` and the typed context in `http/env.ts` before changing the context or middleware wiring.

## Conventions and checks

- The package uses ESM and source-relative imports include the `.js` extension.
- Keep client-visible shapes in `packages/contracts`; this package imports those shared types for API responses.
- Run package checks from the repository root with `pnpm --filter @workspace/api lint`, `pnpm --filter @workspace/api typecheck`, or `pnpm --filter @workspace/api test:run`.

## Related guides

- [API package guide](../README.md)
- [Contracts package guide](../../contracts/README.md)
- [Authentication package guide](../../auth/README.md)
- [Database package guide](../../database/README.md)
