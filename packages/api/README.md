# `@workspace/api`

The product API: a Hono application that owns the template registry, typed oRPC procedures and product HTTP routes. `src/host.ts` composes its outer middleware with the Core-owned Better Auth runtime through Deesse.

## What's included

- **`api`**: the Hono product app, based at `/api/v1`
- **`appRouter`**: the oRPC router, served at `/api/v1/rpc`
- **The template catalog**: persisted template rows and repository snapshots, projected through stable API contracts
- **The middleware chain**: request id, secure headers, CORS, logging, session, rate limit, ETag, error handler

## The paths

| Constant | Value | Serves |
|---|---|---|
| `API_BASE_PATH` | `/api/v1` | The prefix of the whole API |
| `API_RPC_PATH` | `/api/v1/rpc` | The oRPC procedures endpoint |
| `API_AUTH_PATH` | `/api/v1/auth` | The Better Auth handler |
| `API_HEALTH_PATH` | `/api/v1/health` | Liveness |
| `API_READY_PATH` | `/api/v1/ready` | Readiness, 503 when the database is unreachable |

All of them live in `src/constants/base-path.ts`, which is the single source of truth. The Hono routes are written relative to the base path, so `/health` in the code is `/api/v1/health` on the wire.

## Usage

The first-party host is composed inside this package. The Next.js catch-all uses its Hono app through Deesse's Next bridge:

```ts
import { toNextJsHandler } from "deesse/next"
import { apiHost } from "@workspace/api/host"

export const dynamic = "force-dynamic"

const handler = toNextJsHandler({ handler: async (request) => apiHost.fetch(request) })

export const GET = handler.GET
export const POST = handler.POST
export const OPTIONS = handler.OPTIONS
```

Call a procedure with the typed client:

```ts
import { orpc } from "@/lib/orpc"

const { templates } = await orpc.templates.list()
```

## Exports

| Export | Import path | Contents |
|---|---|---|
| `.` | `@workspace/api` | The `api` app, the `appRouter`, the path constants |
| `./router` | `@workspace/api/router` | The oRPC router, used to build a typed client |
| `./base-path` | `@workspace/api/base-path` | The path constants |

## Commands

```bash
pnpm build
pnpm test          # unit, integration and contract suites
pnpm test:run
pnpm test:coverage
pnpm typecheck
pnpm lint
```

## Notes

- The API owns all product routes and its based oRPC router. `src/host.ts` owns outer middleware, the Deesse auth mount and a single RPC-path adapter into this API app.
- The catalog reads persisted template rows and repository snapshots. Template source policy and provider operations live in `@workspace/core`; the API retains request checks, role enforcement and wire error mapping.
- The Better Auth mount is derived from the product `API_PREFIX` and the resolved Deesse runtime paths. `API_AUTH_PATH` must stay aligned with `getDeesse().paths.auth`; a mismatch makes every auth URL return 404 in production.
- If an API feature needs to send email, delegate delivery and templates to [`@workspace/email`](../email/README.md). Do not add a provider client or template to the API; the API guide describes the ownership boundary.

## Related

- **Uses**: [`@workspace/core`](../core/README.md), [`@workspace/contracts`](../contracts/README.md), [`@workspace/env`](../env/README.md)
- **Used by**: [`apps/app`](../../apps/app/README.md), [`apps/cli`](../../apps/cli/README.md), [`apps/web`](../../apps/web/README.md)

The conventions of this package are in [AGENTS.md](AGENTS.md).
