# deesse

## 2.0.0-canary.0

### Major Changes

- Breaking: `DeesseInstance` and `createDeesse()` take Better Auth options as `TAuth` instead of a Better Auth server instance, so the framework composes its own instance. The `authInstance` option of `createDeesse()` is removed; passing it is a type error. `auth.plugins` is removed: list Better Auth plugins through framework plugins in `plugins`, and enable the Next.js cookie integration with `auth.nextCookies`.

### Minor Changes

- Resolve the public auth issuer and default auth/RPC mounts from explicit trusted origin and API-prefix configuration.

- Support registered parameterized Admin pages, application supplied session and role checks, custom Admin layouts, and per-host mount paths.

- Add directly typed native auth plugin options and preserve native Deesse plugin ordering, including the Next product's final `nextCookies()` plugin.

- Add configurable auth and RPC paths, Better Auth instance reuse, and host Hono composition.

- Allow a composed host to retain ownership of its existing RPC routes.

### Patch Changes

- Allow the Drizzle adapter to receive a static schema so adapter construction does not read the database client. Environment-dependent Deesse configuration failures, such as a missing public origin or MCP resource, now reject `auth.$context` during Better Auth initialization instead of throwing while the runtime is composed.

- Test-only change: the architecture guard no longer rejects the `publicOrigin` key in the first-party Deesse composition. The validated `API_BASE_URL` is still passed as the public origin, and the lazy accessor guard is unchanged. No runtime behaviour changes.

- Use workspace peer ranges that pnpm's native release management can process.

- Use workspace-local `@/` aliases for internal imports while keeping emitted package imports resolvable without consumer alias configuration. The Drizzle schema CLI now supports `-h` and `--help` before config validation. Deesse accepts compatible React 19.3 patch releases.

- Updated dependencies:
  - @deessejs/ui@0.4.1-canary.0

## 1.1.0

### Minor Changes

- 69245ab: Expose typed server procedures directly under `deesse.api` with per-call headers and Better Auth session resolution.

## 1.0.0

### Major Changes

- a14fcee: Move the optional Admin plugin into Deesse, expose it through opt-in plugin subpaths, and add the Blog plugin with byte-preserving Markdown content and bounded offset pagination. The Deesse 1.0 API contains both capabilities; the separate Admin package is retired.

## 0.4.0

### Minor Changes

- a6cf6ae: Add the first DeesseJS admin dashboard package, expose typed runtime plugin outputs for schema generation, and let the Drizzle schema CLI read those outputs from the app runtime config.
