# @workspace/api

## 0.5.0

### Minor Changes

- Add an API action to restore a deleted managed Neon project in place.

- Support explicit Component manifest types, built-in Button and immutable DeesseJS registry dependencies, and published source trees.

- Add reviewed, versioned Components and Sections with private raster previews and request-time public catalogue reads.

- Route web and app network calls through first-party client methods. Adds blog, catalogue and avatar upload methods to `@workspace/api/client/web`, and a session method on the new `@workspace/api/client/session` subpath. `WebClientOptions` replaces its `fetch` option with `requestInit`, so the package performs each request itself.

- Add the managed-databases feature flag pilot and its typed API contract.

- Add project-scoped managed Neon database provisioning, credential reveal, and read-only data browsing endpoints.

- Serve the public Components and Sections catalogue and shadcn registry from Git-owned sources, with the old database-backed management runtime removed.

### Patch Changes

- Keep playbook delivery failure logs safe and omit the provider version tag.

- Bound managed database viewer pagination and report oversized pages before returning row values.

- Allow organization managers to unpublish an approved community template.

- Move API persistence behind named Core operations and database query entrypoints without changing wire contracts.

- Move API-owned domain services behind the new internal `@workspace/core` dependency boundary.

- Expose the managed hosting state of organization projects and let owners and admins enable hosting for an imported project, reusing the managed Vercel provisioning.

- Include the published registry source and exact review state in the global-admin registry list and detail responses.

- Manage Preview and Production environment variables for existing managed Vercel projects.

- Isolate the template deletion lifecycle integration test from managed release storage state in other Vitest workers.

- Add a versioned global Components and Sections registry foundation.

- Keep the issuer advertised to MCP clients aligned with DeesseJS token verification.

- Add project display-name updates through the organization-scoped API.

- Make managed Neon database provisioning resumable and add project-scoped deletion with recoverable lifecycle state.

- Add a rate-limited newsletter signup procedure backed by the dedicated Resend topic configuration.

- Preserve privacy safe diagnostics when managed Vercel hosting provisioning fails.

- Allow authorized managers to permanently delete isolated managed template drafts.

- Add authorized template removal to organization and administrator dashboards while retaining lifecycle records and hiding archived templates from future discovery and installation.

- Add an opt-in, bounded diagnostic event after successful community catalogue database reads.

- Inject the stateless Core client into every initial oRPC context.

- Track Playbook signup email outcomes and expose a protected admin listing.

- Move reusable oRPC middleware into a dedicated module directory.

- Grant DS-managed application roles the database and schema privileges required to run and evolve Drizzle migrations.

- Accept hexadecimal Neon database encryption keys and correct Neon region validation for managed database provisioning.

- Updated dependencies:
  - @workspace/contracts@0.3.0
  - @workspace/core@0.0.1
  - @workspace/deesse@0.0.1
  - @workspace/email@0.0.2
  - @workspace/env@0.0.2
  - @workspace/mcp@0.1.4

## 0.4.0

### Minor Changes

- 5d2dac7: Expose global-admin template catalog and publication operations through the Product MCP.
- d181693: Serve repository template previews stored from the current main branch and remove the manual template-image upload procedures.

### Patch Changes

- fd247cd: Send project inquiry notifications after the inquiry is persisted. Delivery failures are logged for manual recovery and do not reject the saved inquiry.
- a38135c: Defer Upstash cache initialization until an API operation runs so Next.js can collect API routes during builds without production credentials.
- Updated dependencies [d181693]
  - @workspace/contracts@0.2.1
  - @workspace/mcp@0.1.3

## 0.3.0

### Minor Changes

- c5bc4d3: Add unified project inquiry intake, administration API, and persistence schema.

### Patch Changes

- Updated dependencies [c5bc4d3]
  - @workspace/contracts@0.2.0
  - @workspace/database@0.2.0
  - @workspace/mcp@0.1.2
  - @workspace/auth@0.1.1

## 0.2.0

### Minor Changes

- 7fc3907: Expose each caller's organizations with their effective billing plan.

### Patch Changes

- ea48001: Expose paid platform template metadata and its access tier through the public API contract while keeping managed archive resolution entitlement-gated.
- Updated dependencies [ea48001]
  - @workspace/contracts@0.1.1
  - @workspace/mcp@0.1.1

## 0.1.0

### Minor Changes

- 92fb760: Add organization block import and publication review APIs, plus public discovery of approved block revisions.
- e866f5a: Add the OAuth-protected DeesseJS product MCP endpoint with the read-only `list_templates` tool. The API injects the existing catalog operation into the internal MCP package, which owns server construction and tool registration. Configure the canonical resource with `MCP_RESOURCE_URL`; production values must use HTTPS. The generated auth schema and migration add the OAuth provider tables required by the endpoint.
- 2df43ce: Add an admin RPC procedure for updating official template catalog metadata.
- d84324b: Add managed presentation image uploads for templates and stable API-hosted image delivery.
- 45ee9ea: Move public web registry and RSS HTTP endpoints into Hono and expose them through web-origin rewrites.

### Patch Changes

- fefb8a9: Centralize construction of the typed browser oRPC client in a browser-safe API subpath.
- 5e60234: Add private image previews to organization templates.
- a0bca67: Validate the browser client's page origin without an unchecked type assertion.
- a808ec6: Return protocol-valid JSON-RPC results from the `list_templates` MCP tool.
- 0bd0d4b: Fetch catalog template details directly for `info` and successful `init` resolution.
- 4f4f1e1: Fix MCP route mounting and protect dynamic-base-URL token verification with shared DPoP replay detection.
- 3751b9a: Add an account-wide organization invitation inbox with verified-recipient access and accept or decline actions.
- 6931a98: Add a typed API operation for listing the current user's organizations and roles.
- 574ff69: Expose MCP protected-resource metadata at its RFC 9728 URL for OAuth discovery.
- 469a158: Add organization member roster and invitation management, including the invitation acceptance flow.
- 47d6353: Add private R2 uploads for personal and organization avatars with image validation, membership-checked reads, removal, and cleanup.
- 0fb1a79: Include presentation image URLs in the admin template list.
- 38e8d9b: Add organization-scoped Pro billing and seat entitlements, including the database table used to assign paid seats.
- Updated dependencies [92fb760]
- Updated dependencies [5e60234]
- Updated dependencies [e866f5a]
- Updated dependencies [0bd0d4b]
- Updated dependencies [6931a98]
- Updated dependencies [47d6353]
- Updated dependencies [d84324b]
- Updated dependencies [38e8d9b]
- Updated dependencies [ebdcd25]
  - @workspace/database@0.1.0
  - @workspace/contracts@0.1.0
  - @workspace/auth@0.1.0
  - @workspace/env@0.0.1
  - @workspace/mcp@0.1.0
  - @workspace/email@0.0.1

## 0.0.2

### Patch Changes

- Updated dependencies [83a37b0]
  - @workspace/database@0.0.1
  - @workspace/auth@0.0.2

## 0.0.1

### Patch Changes

- 28f8e6f: fix(api): `/ready` endpoint now pings Postgres before returning 200. The previous handler wrapped `c.json()` in a try/catch, but `c.json()` never throws — it just builds a Response — so the endpoint always returned `{ status: "ready" }`, giving Kubernetes and load balancers a false ready signal when the database was unreachable. Replaced with `await db.execute(sql\`SELECT 1\`)`; connection failures (ECONNREFUSED, ETIMEDOUT, pool exhaustion) now correctly return 503.
- Updated dependencies [03712ca]
  - @workspace/auth@0.0.1
