# `@workspace/core`

Private product-domain services and orchestration used by the API package. This workspace has no HTTP server or public wire contract.

## Current domains

| Import | Responsibility |
| --- | --- |
| `@workspace/core/feature-flags` | Feature flag catalog and resolution of the current deployment environment. |
| `@workspace/core/organization` | Membership reads and the guarded organization provisioning flow. Auth policy, roles, and active-session checks stay in their owning packages. |
| `@workspace/core/managed-releases` | Expired upload cleanup and release summary queries. The API supplies lazy object storage operations so provider configuration is accessed at the same point in each flow. |
| `@workspace/core/templates` | Repository URL/source policy and snapshot/revision orchestration, managed draft deletion, publication source validation, template image lifecycle, and optional repository preview processing/persistence. GitHub metadata, source reading, and object storage are supplied through explicit capabilities. |
| `@workspace/core/project-inquiries` | Post-persistence acknowledgement and support email orchestration through `@workspace/email`. The API supplies failure logging. |
| `@workspace/core/avatars` | Avatar upload validation, storage key ownership, database lifecycle, organization-role enforcement, and cleanup. The API supplies storage and owns request/session handling and URL construction. |

The root export groups the available domain modules. Add a domain subpath to `package.json` when the API needs to depend on it directly.

## Boundaries

- `packages/api` stays responsible for Hono/oRPC adapters, request and session checks, procedure contract wiring, and error-to-wire mapping.
- `packages/auth` remains the source of truth for organization policies, role checks and entitlements.
- Database reads and writes use `packages/database`; schema and migration ownership stay there.
- Provider implementations stay in a suitable adapter workspace or an explicit API adapter leaf. Core never imports `@workspace/api`.

See [AGENTS.md](AGENTS.md) for implementation rules.
