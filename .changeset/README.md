# Changesets

Changesets record the intended version bump and consumer-facing summary for a public package. The current stable `release.yml` workflow publishes `@deessejs/cli`, `deesse`, `@deessejs/drizzle-adapter`, and `@deessejs/ui` from the versions committed in their package manifests. The version-preparation workflow supports numbered canary lanes for all four packages. Publication remains an explicit separate workflow.

`create-deesse-app` is an existing npm package, but it is not part of `release.yml` in this release-process change. Its release path should not be inferred from the workflows described here.

## When to add a Changeset

Add one when a pull request changes the published behavior, public API, runtime dependencies, or installable files of an existing public package:

- `apps/cli` changes that affect `@deessejs/cli`.
- `apps/deesse` changes that affect `deesse`.
- `apps/deesse-drizzle-adapter` changes that affect `@deessejs/drizzle-adapter`.
- `apps/ui` changes that affect `@deessejs/ui`.
- Existing CLI surfaces in `apps/create-deesse-app`, `packages/contracts`, or `packages/api` that affect the CLI.

The first PR that introduces `deesse` or `@deessejs/drizzle-adapter` sets each package's baseline version directly in its `package.json`; that initial addition does not need a Changeset bump. Later PRs touching those packages require Changesets. `@deessejs/ui` already exists on npm, so its manifest must follow the published version line during version preparation. Admin is an optional built-in Deesse plugin and is released as part of `deesse`.

Skip a Changeset for internal-only changes, tests, documentation, formatting, or dependency updates that do not change consumer behavior. Template catalog content changes do not bump the CLI because templates are served by the API and the CLI is their client.

## Format

Create a uniquely named Markdown file in `.changeset/`:

```markdown
---
"deesse": minor
"@deessejs/drizzle-adapter": patch
---

Add the framework capability and adapter fix for consumers.
```

Use `patch` for compatible fixes, `minor` for compatible features, and `major` for breaking changes. Include only the package or packages whose published behavior changes.

## Pull request and release flow

1. Add the Changeset with the code change. `changesets-check.yml` requires a valid Changeset when an existing public package surface changes.
2. Merge to `staging`. `.github/workflows/version-packages.yml` uses pnpm 12.30.0 native release management to reconcile declared intents, package dependency closure, per-package lanes, changelogs, manifests, the lockfile, and `.changeset/ledger.yaml` into one rolling version PR. The four public packages, `@deessejs/cli`, `@deessejs/ui`, `deesse`, and `@deessejs/drizzle-adapter`, start on the `canary` lane. A normal staging push follows the lane membership in the staging tree, so a package that has been graduated remains on stable. To target canary or graduate specific packages, manually dispatch the workflow with comma-separated public package names in `canary_packages` and/or `stable_packages`. A package cannot be selected in both fields. Stable selections first run through native canary preparation, move only those packages to `main`, and run native version preparation again. pnpm expands filtered plans for fixed groups and workspace dependency closure. Other selected packages remain on canary. Public workspace peers use `workspace:` ranges so native pnpm can propagate dependency versions; the packed manifest and publication preflight check that those ranges resolve on a compatible channel. These intermediate passes do not publish npm.

   Each generated version commit records its canary and stable package selections as replay inputs. Before any existing version branch can be updated, the workflow reads each commit's exact staging source and selections, replays that native pnpm plan, and requires complete Git tree equality. The selections and commit metadata are not proof of integrity. The staging ancestry and exact regenerated tree are. A mismatch fails before any branch write.
3. Package version preparation does not publish npm. App promotion from staging to main remains separate from npm publication, and ordinary pushes to either branch do not publish packages.
4. Manually run `release-artifacts.yml` from `staging` or `main` with an exact ancestor source SHA and an explicit allowlist subset. It builds and packs only those packages without registry credentials, validates packed manifests and channel safety, and uploads immutable tarballs with SHA-512 integrity records.
5. Manually dispatch `release.yml` with the artifact run ID, source SHA, and the same package set. The publisher accepts only a successful artifact run whose exact workflow path and head branch identify `staging` or `main`; the source SHA must be an ancestor of both that builder commit and the publishing branch. It downloads that run's artifact, recomputes every digest, rejects prerelease dependency ranges in stable artifacts, and checks required runtime and peer ranges against npm before publication. Missing optional dependencies do not block publication. Bundled dependencies must be declared, present in the tarball, and safe for the package's channel. Packages publish in dependency order with npm Trusted Publishing and provenance. An existing version is accepted only when its registry integrity matches the selected tarball.
6. The framework publishes before the adapter, because the adapter declares `deesse` as a peer dependency. The workflow's explicit order is UI, framework, adapter, then CLI.

The version workflow uses the native `GITHUB_TOKEN` with only `Contents: write` and `Pull requests: write`. It does not publish npm. GitHub does not expose the version branch ruleset bypass list to this token, so the repository owner must manage the ruleset separately. Restrict creation, updates, and deletion of `automation/version-packages` to the GitHub Actions integration, block non-fast-forward updates, and do not add human or role bypass actors. The ruleset must target that exact branch. The tree guard verifies generated contents, not the live ruleset or its bypass list. All workflows using `GITHUB_TOKEN` share the Actions integration identity, so the ruleset cannot isolate this workflow from another authorized workflow with write permission.

Because the version workflow creates or updates the rolling PR with `GITHUB_TOKEN`, its `pull_request` workflows may wait for a repository write user to approve runs after the PR is opened, synchronized, or reopened. Approve those checks for each generated update. This manual approval does not trigger npm publication.

The first `@deessejs/drizzle-adapter` publication remains blocked on the package's npm registration and trusted publisher setup. The previous stage-only bootstrap path is not part of this workflow. Do not add a registry token or stage an initial version through these workflows.

The adapter needs an owner-managed npm registration and Trusted Publisher setup before it can be selected. No secrets or registry settings are configured by this repository change.

`@deessejs/ui` is an existing npm package. Releases use its GitHub Actions Trusted Publisher configured for `deessejs/deessejs` and `release.yml`; no npm write token is used.

## Examples

```markdown
---
"deesse": patch
---

Fix the framework's request handling for consumers.
```

```markdown
---
"@deessejs/drizzle-adapter": minor
---

Add a compatible schema-generation option to the PostgreSQL adapter.
```

## See also

- [CONTRIBUTING.md](../CONTRIBUTING.md)
- The release-engineering process in the DeesseJS Nuclino workspace.
