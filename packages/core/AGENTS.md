# packages/core

This package owns product-domain services and orchestration separated from the API transport layer.

## Boundaries

- `packages/api` owns Hono and oRPC composition, request and session checks, procedure contracts, and error mapping to HTTP or wire responses. Core must never import `@workspace/api`.
- Core owns auth-adjacent organization policy, role, entitlement rules, and domain use cases. Product Better Auth configuration and plugin composition live in `packages/deesse`; Core does not depend on that package. Keep request/session binding and product HTTP behavior in `packages/api`.
- Persisted domain operations use named query entrypoints from `@workspace/database`. Database owns SQL and table access; Core owns auth-adjacent policy, orchestration, and product auth composition, not the schema or migrations.
- Provider integrations with product-domain responsibility live in their domain under `packages/core/src/`. Reuse lower-level packages such as `@workspace/storage` and `@workspace/cache`; keep transport and request/session binding in `packages/api`. Configuration values come from `@workspace/env`, and core must never import the API.
- Template source policy, repository snapshot mapping, provider operations, catalog labels/image names, and optional preview validation/normalization belong in `core/templates` and its GitHub integration. Preserve optional-preview failure behavior and upload-before-database-record ordering.
- Keep user-visible contracts and HTTP shapes in `packages/contracts` and the API package.

## Conventions

- Use ESM and explicit `.js` extensions on relative imports.
- Shared dependency versions come from the root workspace catalog.
- Export domain modules through this package's explicit exports map and domain barrels.

## Commands

```bash
pnpm --filter @workspace/core lint
pnpm --filter @workspace/core typecheck
pnpm --filter @workspace/core test:run
```
