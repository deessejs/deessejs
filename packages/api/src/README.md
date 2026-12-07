# API source map

This directory implements the DeesseJS HTTP API and its typed procedures. For the package's public exports and package-level conventions, see the [API package guide](../README.md).

## Directories and entry points

| Path | Responsibility |
| --- | --- |
| `index.ts` | Creates the Hono app, applies shared middleware, mounts direct HTTP routes and oRPC, and exports the app, router, and path constants. |
| `client/` | Browser client factory for the typed oRPC API, with the API URL based on the page origin by default. |
| `constants/` | API path constants, logger setup, and version values. `base-path.ts` is the source of the API prefix and derived paths. |
| `adapters/` | API-side provider integrations and composition, including avatar storage, cache/rate-limit composition, GitHub and GitHub App, managed databases, and managed release storage. |
| `adapters/github/template-repositories.ts` | Credential-bound GitHub repository metadata, README, and commit operations supplied to core template acquisition. |
| `http/` | Hono environment, middleware, direct HTTP route mounts, and the adapter that connects Hono requests to oRPC. `http/index.ts` is the barrel for this layer. |
| `orpc/` | Shared procedure context and middleware, router composition, and typed procedure implementations. |
| `templates.ts`, `templates-images.ts`, `templates-labels.ts` | Curated template rows and template label/image exports used by API features. |

## Request and procedure path

`index.ts` creates the Hono application with `API_BASE_PATH`, installs request-wide middleware, and calls `mountHttp` and `mountRpc`. The application mount in the consuming app exposes this API. Direct Hono routes are registered relative to the base path in `http/routes/`; for example, `/health` is served under the API prefix.

Requests to `/rpc/*` pass through the session middleware and are handled by `http/mount-rpc.ts`. That mount uses `orpc/routes/app-router.ts` to connect procedure groups and builds their shared context from the request headers, session, user, and request ID. `orpc/base.ts` provides the shared base procedure; the middleware and route modules add the relevant behavior and operations.

Template procedures compose core template acquisition and preview operations with the GitHub provider, the registry source reader, and API storage configuration. Core owns repository source policy and preview processing; API routes keep request/session checks, error mapping, and provider/storage composition.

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
