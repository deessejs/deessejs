# Command utilities

This folder contains the operations that command handlers call to do the actual work. Some helpers only resolve or validate data. Others read or write project files, download archives, or start package-manager processes, so check the specific helper before changing its side effects.

## Follow a template workflow

For `deessejs template init`, the command handler delegates several steps here:

1. `resolve-template.ts` identifies the requested catalog template or GitHub repository.
2. `template-plan.ts` reads the descriptor and builds the list of project files to create.
3. `project-config.ts` validates an included `deesse.json` or prepares a default one.
4. `materialize.ts` writes the planned files safely into the target directory.
5. `detect-pm.ts` and `spawn.ts` support optional dependency installation.

Managed template downloads, paid-template access, and descriptor version updates are handled by `download-managed-archive.ts`, `paid-template-access.ts`, and `template-version.ts`.

## Follow a block workflow

`add-block.ts` coordinates `deessejs block add`. The related helpers split the task into smaller responsibilities:

- `add-source.ts` resolves and loads a local, GitHub, or published block.
- `add-target.ts` resolves the receiving package from the project's `deesse.json`.
- `add-plan.ts` calculates file and dependency changes.
- `add-executor.ts` applies a confirmed plan.
- `add-types.ts` defines the data structures shared by those steps.
- `resolve-block-info.ts` reads and validates block descriptors and their referenced assets for inspection and source resolution.

## Other helpers

- `github-repository.ts` parses GitHub repository URLs used by template and block commands.
- `organization-slug.ts` derives a slug from an organization name.
- `publish-release.ts` packages and publishes a local managed release.
- `sleep.ts` supports timed polling.
- `cross-spawn.d.ts` and `semver.d.ts` provide TypeScript declarations for external modules.

When a helper depends on server data or performs an API operation, follow its imports into `src/api/`. The shared command-level map is in `src/README.md`.
