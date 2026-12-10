# packages/deesse

This package owns the first-party Deesse runtime construction and product framework options. The published framework remains `apps/deesse` with package name `deesse`.

## Boundaries

- Construct exactly one product Deesse runtime and one Better Auth instance here. API mounts that runtime through `packages/api/src/host.ts`.
- Own product Better Auth options, plugin composition, auth base path, issuer and host allowlist. Keep the existing Database adapter and session store.
- Depend on Core for domain policies and use cases, Database for the auth adapter, Env for configuration, and Email for transports. Core must not depend on this package.
- Keep organization policy, role checks and provisioning use cases in `packages/core`. Inject the configured auth endpoint where a domain use case needs it.
- Keep product Hono routes, oRPC procedures, session and permission checks, and wire error mapping in `packages/api`.
- Keep Next-specific layouts, error boundaries, UI and registered Admin page components in `apps/app`.
- Do not rename or publish `apps/deesse` / `deesse`.

## Conventions

- Use ESM and explicit `.js` extensions on relative imports.
- Shared dependency versions come from the root workspace catalog.
- Keep this package server-only. Browser code uses the app-owned client facade.

## Commands

```bash
pnpm --filter @workspace/deesse lint
pnpm --filter @workspace/deesse typecheck
pnpm --filter @workspace/deesse test:run
```
