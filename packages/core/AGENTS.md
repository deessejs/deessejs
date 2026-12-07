# packages/core

This package owns product-domain services and orchestration separated from the API transport layer.

## Boundaries

- `packages/api` owns Hono and oRPC composition, request and session checks, procedure contracts, and error mapping to HTTP or wire responses. Core must never import `@workspace/api`.
- `packages/auth` remains authoritative for identity, organization policies, roles, and entitlements. Core may call those APIs without copying their rules.
- Persisted domain operations use `@workspace/database`. Core owns domain queries and orchestration, not the schema or migrations.
- Provider clients and credential/configuration setup stay behind an existing adapter workspace where one fits, or a clearly scoped adapter under `packages/api/src/adapters/`. Pass those capabilities into core services; do not make a generic core package own unrelated provider clients.
- Template source policy, repository snapshot mapping, and optional preview validation/normalization belong in `core/templates`. The API supplies credentialed GitHub metadata operations, a `TemplateSourceAdapter`, and a lazy storage port. Preserve optional-preview failure behavior and upload-before-database-record ordering.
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
