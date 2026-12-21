# @deessejs/cli

## 4.0.0

### Major Changes

- 0c0adde: Move block installation to the canonical `deessejs block add` command.

### Minor Changes

- 9345359: Allow blocks to add standalone apps to pnpm workspaces.
- da90467: Add standalone pnpm workspace apps from blocks with configurable names.
- dd88ad5: Select JSON or human-readable results with `--output json` or `--output text` on commands that support both formats.
- 8b3156c: Add organization-scoped `project list` and `project info` commands.
- 09f4fdc: Add the `deessejs project add` workflow for importing an existing GitHub repository into an organization.

### Patch Changes

- 823fcf9: Reject unsupported explicit package manager overrides.
- Use workspace-local `@/` aliases for internal imports while keeping emitted package imports resolvable without consumer alias configuration.
- 1fa7274: Accept valid integration export names when checking blocks.

## 3.6.1

### Patch Changes

- 1fa7274: Accept valid integration export names when checking blocks.

## 3.6.0

### Minor Changes

- 6bdf70a: Extend block descriptor V1 and `deessejs add` with safe existing-package file targets and previewable declarative integrations for runtime plugins, Admin pages, and CSS imports.

### Patch Changes

- c3a00bb: Group template, block, and organization command handlers under dedicated directories, with one file per command and shared helpers where needed.

## 3.5.0

### Minor Changes

- ebdbf97: Add commands to select and inspect the active organization for the server session.

## 3.4.1

### Patch Changes

- f0a4d82: Use the signed-in session to discover and initialize paid platform templates, with authenticated responses excluded from the shared catalog cache.

## 3.4.0

### Minor Changes

- dfdb3cd: Add the `deessejs add` command for planning and installing block sources into an explicitly selected package target.
- a601dff: Add `deessejs update` and `deessejs upgrade` commands for checking and applying CLI updates.
- db1f259: Make JSON the default output for operational CLI commands and retain human-readable output with `--verbose`.
- b4e0a58: Add `auth login --no-open` for device approval in managed browsers and accept relative verification URLs returned by the API.
- 468e6be: Add source-neutral managed templates that can be created without a public GitHub repository, published from a clean local project, and initialized from private managed archives.
- af0ebd2: Prepare the 3.1.0 CLI release with the staged `add`, `templates`, catalog-cache, and `-v` improvements.

### Patch Changes

- 6cf45ec: Expose platform-owned official blocks through the Blocks registry contract.
- 7fd561f: Fix CLI logout to send valid JSON to Better Auth and report local credential cleanup separately from server revocation.
- 1706a8b: Enforce organization Pro entitlements when listing or resolving official templates and blocks.
- 4a9bb9c: Add `-v` as a short alias for `--version` in the CLI.
- 8830199: Use `deessejs template` as the canonical command group and keep `templates` as a backward-compatible alias.
- e4dcd7b: Sort CLI help commands alphabetically.

## 3.3.0

### Minor Changes

- Add local major, minor, and patch version bump commands for template descriptors.

## 3.2.0

### Minor Changes

- Add authenticated managed template and block release publishing, release listing, and managed artifact initialization.

## 3.1.0

### Minor Changes

- Add `deessejs add` to plan and install block sources into an explicitly selected package target.
- Cache validated template catalog responses for repeated CLI list commands.
- Move template listing, inspection, and initialization under the `deessejs templates` command namespace.
- Fetch catalog template details directly for `info` and successful `init` resolution.
- Add `-v` as a short alias for `--version`.

## 3.0.0

### Major Changes

- Create a default `deesse.json` when initializing templates that do not include one, and validate project configs provided by templates. Requires Node.js 22.14 or later.

### Minor Changes

- Add commands to list, inspect, and add organization-owned templates.
- Add organization list, info, and create commands.

## 2.0.1

### Patch Changes

- 3c707fa: Mark `@workspace/contracts` as private so the release workflow stops trying to publish it.

  What's in this patch:

  - `packages/contracts/package.json` reverts to `"private": true`. Earlier attempts at the same fix marked it `private: false` to satisfy Changesets' versioned-dependency check (because `@deessejs/cli` used to list it as a runtime dependency). With that dependency moved to `devDependencies` (PR #20), Changesets no longer needs the workaround and respects `private: true` as the canonical signal for 'never publish this package'.
  - The previous attempts to fix this resulted in `pnpm changeset publish` trying to `PUT @workspace/contracts@0.0.1` to the public npm registry, which 404'd. With `private: true`, Changesets skips the package entirely on publish.
  - `apps/cli/src/cli-self-version.ts` is bumped from `1.1.0` to `1.1.1` to match the new `apps/cli/package.json` version (kept in sync by the drift check test).

  After this release, `npx @deessejs/cli@latest --version` should return `1.1.1` and the install should complete without any 404.

- 5d6a790: Unblock the release workflow. Changesets has been failing at `pnpm changeset version` since the oRPC migration added `@workspace/api` and `@workspace/contracts` as dependencies of the published CLI; Changesets refuses to bump a package that depends on a skipped package.

  What's in this patch:

  - `.changeset/config.json` flips `privatePackages` from `{ version: false, tag: false }` to `{ version: true, tag: false }`. Private workspace packages are now versioned (so the dependency graph stays consistent) but never tagged or published. Implements ADR-012.
  - `apps/cli/package.json` drops the duplicate `@workspace/contracts` entry from `dependencies`. The package stays in `devDependencies` for typecheck; runtime code is still inlined by tsup via `noExternal: [/^@workspace\//]`.

  No behavior change at runtime. The next release workflow run after this lands on `main` will bump the CLI to `2.0.1` and publish it on npm.

- 6762ae0: Reposition discoverability metadata: replace the `saas-template` npm keyword with `deessejs-main-app` to match the repo's new identity. No behavior change, no API change, no runtime impact — search-engine metadata only.

  This is one of several commits shipping under the `chore(brand):` theme to reposition this repo as the DeesseJS main app (see `docs/engineering/plans/deessejs-main-app-repositioning.md`). The keyword change is isolated to `apps/cli/package.json`; the package name (`@deessejs/cli`) and `repository.url` were already aligned with the new identity.

## 1.1.1

### Patch Changes

- d8afed0: Hotfix release: bundle `@workspace/contracts` into the CLI so installs stop 404'ing.

  What's in this patch:

  - The CLI's published tarball previously listed `@workspace/contracts`
    as a runtime dependency, but `@workspace/*` packages are workspace-only
    and never published to npm. `npx @deessejs/cli@1.1.1` would install
    the tarball successfully but then fail with `404 Not Found - GET
https://registry.npmjs.org/@workspace%2fcontracts` when npm tried
    to resolve that dependency. The CLI itself was unused because the
    install errored out.
  - `apps/cli/tsup.config.ts` now sets `noExternal: [/^@workspace\//]`,
    which tells tsup to inline any `@workspace/*` import into
    `dist/index.js` at build time instead of leaving an `import` that
    would need to resolve at runtime.
  - `apps/cli/package.json` moves `@workspace/contracts` from
    `dependencies` to `devDependencies`. The package is still consumed
    in the monorepo via the workspace protocol (dev-time), but it
    no longer appears in the published `package.json` (consumer-time).

  Trade-off: the CLI's bundle now contains an inlined snapshot of
  `@workspace/contracts`. A contract change requires a CLI re-bundle
  - re-publish. This is the standard pattern for Zod-based libraries
    that ship contracts internally (tRPC, etc.).

  Verification:
  - `pnpm --filter @deessejs/cli build` produces `dist/index.js` (551 KB).
  - `grep "@workspace" apps/cli/dist/index.js` returns 0 matches
    (the import is fully inlined).
  - `grep -c "TemplatesListResponseV1" apps/cli/dist/index.js` returns
    2 occurrences (the schema definition + its runtime usage).
  - `pnpm --filter @deessejs/cli test`: 53/53 green.
  - `pnpm --filter @deessejs/cli lint`: clean.
  - `pnpm --filter @deessejs/cli typecheck`: clean.

  After this release, `npx @deessejs/cli@latest --version` should
  return `1.1.2` and the install should succeed without any 404.

- c0fe9f1: Hotfix release: ship the compiled CLI bundle and correct the upgrade hint.

  What's in this patch:

  - The release workflow (`.github/workflows/release.yml`) now runs
    `pnpm build` for publishable packages (`@deessejs/cli`,
    `@workspace/contracts`) between the version bump and the
    `pnpm changeset publish` step. The 1.1.0 release shipped without
    the `dist/` directory in the published tarball, so `npx
@deessejs/cli` and `pnpm dlx @deessejs/cli` both failed with
    "'deessejs' is not recognized" — the bin target pointed at a
    file that didn't exist in the package.
  - The version-check warning (`apps/cli/src/version-check.ts`) now
    prints `pnpm dlx @deessejs/cli@latest` instead of `pnpm dlx
deessejs@latest`. The unscoped `deessejs` name on npm belongs to
    an unrelated package, so the old hint pointed users at the
    wrong install command.

  No functional change to CLI behavior. The bundle is now included
  in the tarball, and the upgrade message points at the correct
  package.

## 1.1.0

### Minor Changes

- 97bd9be: Add npm publish flow with trusted publisher. `apps/cli` becomes a public npm package accessible via `npx deessejs@latest`. Initial public release at 0.2.0.
- f13965a: Make the CLI resilient to backend outages and to backend drift.

  - Disk cache at `~/.deessejs/templates.json` (JSON, atomic write). Subsequent
    `deessejs list/info/init` calls send `If-None-Match` against the server's
    ETag and serve the cached body on a 304.
  - Retry on transient failures (3 attempts, 250ms / 750ms / 2s backoff with
    jitter). Retries on network errors, HTTP 5xx, and HTTP 429 (honors the
    server's `X-RateLimit-Reset`). Graceful fallback to the disk cache when
    the backend is unreachable and a cache entry exists.
  - New global `--offline` flag that skips the network entirely and serves
    the on-disk cache. Errors with a clear message if no cache is available.
  - Non-blocking CLI version probe against `/api/v1/cli-version` on startup.
    Prints a warning when the local version is below `minSupported`, with a
    hint to upgrade via `pnpm dlx deessejs@latest`. The probe is best-effort
    and never fails the command.
  - HTTP routes move from `/api/templates` to `/api/v1/templates`. The CLI
    points at the new path by default; the `--api-url` flag and
    `DEESSEJS_API_URL` env var still override.

  Internal note: the new `--offline` flag is a global option and may appear in
  help output for every subcommand.
