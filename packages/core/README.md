# `@workspace/core`

Private product-domain services and orchestration used by the API package. This workspace has no HTTP server or public wire contract.

## Current domains

| Import | Responsibility |
| --- | --- |
| `@workspace/core/feature-flags` | Feature flag catalog and resolution of the current deployment environment. |
| `@workspace/core/organization` | Membership reads and the guarded organization provisioning flow. Auth policy, roles, and active-session checks stay in their owning packages. |
| `@workspace/core/managed-releases` | Expired upload cleanup, release summary queries, and configured storage operations. |
| `@workspace/core/templates` | Repository source policy, snapshot/revision orchestration, managed draft deletion, publication validation, image lifecycle, and optional repository preview processing/persistence. The GitHub provider lives in `@workspace/core/integrations/github`. |
| `@workspace/core/project-inquiries` | Post-persistence acknowledgement and support email orchestration through `@workspace/email`. The API supplies failure logging. |
| `@workspace/core/avatars` | Avatar storage, upload validation, storage key ownership, database lifecycle, and cleanup. The API owns request/session checks, permission enforcement, and URL construction. |
| `@workspace/core/managed-databases` | Neon provider operations, database inspection, and encrypted credential handling. The API owns request authorization and response/error mapping. |
| `@workspace/core/integrations/github-app` | GitHub App state, OAuth calls, project configuration/repository reads, and encrypted user token storage. |
| `@workspace/core/cache` | Lazy cache configuration and provider-backed rate-limit operations. The API supplies its structured logging callback and route policy. |
| `@workspace/core/templates/labels` and `@workspace/core/templates/image-names` | Client-safe catalog labels and deployed image-name allowlist. |

The root export groups the available domain modules. Add a domain subpath to `package.json` when the API needs to depend on it directly.

## Boundaries

- `packages/api` stays responsible for Hono/oRPC adapters, request and session checks, procedure contract wiring, and error-to-wire mapping.
- Core owns the product Better Auth configuration, plugins, and organization policy, role, and entitlement rules under `src/auth/`.
- Database reads and writes use `packages/database`; schema and migration ownership stay there.
- Product-domain provider integrations live under their domain in core. Reuse lower-level packages such as storage and cache. Core never imports `@workspace/api`.

See [AGENTS.md](AGENTS.md) for implementation rules.
