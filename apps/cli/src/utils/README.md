# CLI workflow utilities

The command handlers in `../commands/` delegate workflow steps to this folder. These helpers implement the template and block operations that make changes to a project, along with package-manager and release tasks.

## Template initialization

For `deessejs template init`, the path through these helpers is:

1. `resolve-template.ts` finds a catalog template or parses a direct GitHub repository URL.
2. `template-plan.ts` reads the template descriptor and builds the selected file plan.
3. `project-config.ts` validates an included `deesse.json` or creates a default one.
4. `materialize.ts` writes the planned files into the target directory.
5. `detect-pm.ts` and `spawn.ts` support optional dependency installation.

`download-managed-archive.ts` retrieves managed template releases. `paid-template-access.ts` checks access for paid managed templates. `template-version.ts` updates the version in `deesse-template.json`.

## Block addition

`add-block.ts` coordinates `deessejs add`. It uses these helpers to handle each part:

- `add-source.ts` loads a local, GitHub, or published block.
- `add-target.ts` resolves the receiving package from `deesse.json`.
- `add-plan.ts` calculates file and dependency changes.
- `add-executor.ts` applies a confirmed plan.
- `add-types.ts` defines the data passed between those steps.
- `resolve-block-info.ts` reads block descriptors and referenced assets for `block info`, `block check`, and source resolution.

## Other operations

- `github-repository.ts` parses GitHub repository URLs used by template and block commands.
- `organization-slug.ts` derives an organization slug from its name.
- `publish-release.ts` packages and publishes a local managed release.
- `sleep.ts` supports the polling loop used during device login.
- `cross-spawn.d.ts` and `semver.d.ts` define TypeScript types for external modules.

The command-level map is in `../README.md`. API calls used by helpers are in `../api/`.
