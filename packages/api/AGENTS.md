# packages/api

You own the server: the Hono application, the oRPC router, the registry endpoint and the mount point where Better Auth is served. A request enters here and leaves as a typed response.

The [root guide](../../AGENTS.md) holds the rules that cut across every workspace: the API path, the auth base path, the wire contracts, the research protocol and the git workflow. Read it when your change touches one of them, not before every edit.

## Key files

| Path | Owns |
|---|---|
| `src/index.ts` | The based product Hono app, product routes and session middleware. |
| `src/host.ts` | Outer Hono composition, Deesse mounts, and one dispatch into the product app. |
| `src/constants/base-path.ts` | The API path. The single source of truth. |
| `src/http/routes/http.ts` | The plain HTTP routes, including the Better Auth mount. |
| `src/http/middleware/` | request id, secure headers, session, rate limit, etag, bucket, error handler. |
| `src/http/mount-rpc.ts` | The oRPC mount. |
| `src/orpc/routes/` | Typed procedures grouped under `admin/`, `organization/`, `template/`, and `managed/`, plus focused domain modules and the app router that mounts them. |
| `@workspace/core/organization` | The membership read and organization provisioning orchestration. |
| `src/cache.ts` | Composes the core cache capability with API structured logging. |
| `@workspace/core/avatars` | Avatar storage implementation, upload lifecycle, normalization and cleanup. The API retains session and organization permission checks. |
| `@workspace/core/templates` | Template source policy, repository snapshot orchestration, image lifecycle, label/image catalogs and repository preview processing. |
| `@workspace/core/integrations/github` | GitHub REST provider used by template source acquisition. |
| `@workspace/core/integrations/github-app` | GitHub App OAuth/install state, repository/config operations, and encrypted user connections. |
| `@workspace/core/managed-databases` | Neon provider operations, database inspection and encrypted credential handling. The API retains access checks and wire error mapping. |
| `@workspace/core/managed-releases` | Managed release storage configuration and domain-facing storage operations. |
| `src/http/env.ts` | The typed environment of the Hono context. |

## The paths

| Constant | Value | Serves |
|---|---|---|
| `API_BASE_PATH` | `/api/v1` | The prefix of the whole API. |
| `API_RPC_PATH` | `/api/v1/rpc` | The oRPC procedures endpoint. |
| `API_AUTH_PATH` | `/api/v1/auth` | The Better Auth handler. |
| `API_HEALTH_PATH` | `/api/v1/health` | The liveness route. |
| `API_READY_PATH` | `/api/v1/ready` | The readiness route, which fails with 503 when the database is unreachable. |
| `/api/v1/schema/project/v1.json` | The project configuration schema, also exposed at the canonical app-domain URL by a Next.js rewrite. |

The Hono routes are written relative to the base path, so `/health` in the code becomes `/api/v1/health` on the wire. The oRPC client targets `API_RPC_PATH`.

**Never hardcode `/api/v1` in an app or a package.** Import the constant. When a V2 is introduced, define `API_BASE_PATH_V2`, point `API_BASE_PATH` at it, and keep V1 served as a deprecated alias for the CLI clients already installed in the wild.

## Invariants

- **The Hono product app is the route boundary.** Applications call its procedures through clients; they never import runtime auth or database implementations. `src/host.ts` composes outer middleware and Deesse using the first-party runtime exported by `@workspace/deesse`. Deesse owns the Better Auth configuration and Database owns the adapter.
- **The Hono product app owns every product route.** `src/host.ts` mounts Deesse at the full auth and RPC paths. Its RPC handler forwards once into this based app so the existing product router and session middleware remain the only product execution path.
- **All email delivery goes through `packages/email`.** If an API feature needs to send email, call the email package's supported interface. Do not add a Resend/provider client, transport or message template here. The API and auth may adapt their own domain events, but their adapters are not interchangeable; `packages/email` owns delivery and templates. See [packages/email](../email/AGENTS.md).
- **The Better Auth mount is `/api/v1/auth/*`,** derived from the product `API_PREFIX` and resolved by the single Deesse runtime. Keep `API_AUTH_PATH` aligned with `getDeesse().paths.auth`; the auth configuration belongs to `packages/deesse` and request/route ownership belongs here.
- **The CORS allowlist echoes the origin only when the host is permitted.** The credentials mode forbids the wildcard `Access-Control-Allow-Origin`, so the origin function returns the origin or `null`, never `*`.
- **The runtime template catalog is persisted.** API template procedures read template rows and repository snapshots from `@workspace/database`. Core owns GitHub repository source policy and snapshot orchestration; the API binds the credentialed GitHub REST provider and maps domain errors to procedure errors.

## Conventions

- Relative imports carry the `.js` extension, and the package is ESM.
- The exports map is the package surface: `.`, `./router`, `./client/web` and `./base-path`.
- The typed context lives in `src/http/env.ts`. A middleware that stores something in the context declares it there first.

## Commands

```bash
pnpm build         # tsc
pnpm test          # vitest
pnpm test:run
pnpm test:coverage
pnpm typecheck
pnpm lint
```

The tests live in `tests/`: `unit/`, `integration/` and `contract/`.

## Related guides

- [Root guide](../../AGENTS.md)
- [packages/core](../core/AGENTS.md)
- [packages/contracts](../contracts/AGENTS.md)
- [packages/database](../database/AGENTS.md)
- [apps/app](../../apps/app/AGENTS.md)
