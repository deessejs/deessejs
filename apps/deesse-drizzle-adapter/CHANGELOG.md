# @deessejs/drizzle-adapter

## 2.1.0-canary.0

### Minor Changes

- Allow the Drizzle adapter to receive a static schema so adapter construction does not read the database client. Environment-dependent Deesse configuration failures, such as a missing public origin or MCP resource, now reject `auth.$context` during Better Auth initialization instead of throwing while the runtime is composed.

### Patch Changes

- Use workspace peer ranges that pnpm's native release management can process.

- Use workspace-local `@/` aliases for internal imports while keeping emitted package imports resolvable without consumer alias configuration. The Drizzle schema CLI now supports `-h` and `--help` before config validation. Deesse accepts compatible React 19.3 patch releases.

- Updated dependencies:
  - deesse@2.0.0-canary.0

## 2.0.0

### Major Changes

- a14fcee: Move the optional Admin plugin into Deesse, expose it through opt-in plugin subpaths, and add the Blog plugin with byte-preserving Markdown content and bounded offset pagination. The Deesse 1.0 API contains both capabilities; the separate Admin package is retired.

### Patch Changes

- Updated dependencies [a14fcee]
  - deesse@1.0.0

## 1.0.0

### Major Changes

- a6cf6ae: Add the first DeesseJS admin dashboard package, expose typed runtime plugin outputs for schema generation, and let the Drizzle schema CLI read those outputs from the app runtime config.

### Patch Changes

- Updated dependencies [a6cf6ae]
  - deesse@0.4.0
