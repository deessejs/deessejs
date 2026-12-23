---
name: release-engineering
description: Plan, validate, and review safe package releases in DeesseJS. Use for release scope, version intent, artifact construction, publication, provenance, or release workflow changes.
---

# Release engineering

Use this skill when preparing or reviewing a release. It documents operating guidance and does not authorize publishing, changing production settings, or merging a PR. For DeesseJS, read the root `AGENTS.md`, `.changeset/README.md`, `.changeset/config.json`, `package.json`, `pnpm-workspace.yaml`, `turbo.json`, and the relevant release workflows before acting. Treat those files as the source of current behavior.

## Establish the release boundary

1. Name the source branch, exact commit SHA, release channel, and intended packages. Determine whether the request is a preview, canary, prerelease, or stable release. Do not infer one channel from another.
2. Derive the publish set from an explicit allowlist of public packages, then close it over runtime, peer, optional, and bundled dependencies that must be published or already available. Verify dependency order and peer ranges. A Turbo task graph, `turbo prune`, package directory, or package manager workspace membership is not proof of publication scope.
3. Use Turbo's affected-package query only to identify candidate workspaces. Supply explicit base and head revisions and ensure the checkout has the required Git history. Check the command's output against the release allowlist. Task inputs and cache dependencies describe work and invalidation; they do not define package publication boundaries.
4. Keep preview artifacts separate from npm channels. `pkg-pr-new` produces commit-specific install previews for review. It does not create a numbered npm canary or stable release. Never publish untrusted pull request code or artifacts.

## Record version intent

- Changesets-format Markdown records consumer-facing bump intent. Native pnpm 12.30.0 release management consumes those files and tracks partial consumption in `.changeset/ledger.yaml`. Follow `.changeset/README.md`, the workspace lane config, changelog and private-package behavior, and the repository validator. Review the ledger and all pending intent before preparation; do not assume a PR-local view captures the global release state.
- Workspace packages, including public peers, must declare internal release dependencies with `workspace:` ranges. pnpm 12.30.0 rejects a plain semver or catalog peer range when the named package is in the workspace; packing resolves `workspace:` to the package's published semver range. Check the packed range against the dependency package's selected channel and registry availability.
- Respect Changesets `fixed`, `linked`, and `ignore` semantics when present. A fixed group moves together; a linked group shares a version line; ignored packages have special dependency-update restrictions. Read the actual config before calculating outcomes. DeesseJS currently has no configured fixed/linked groups and `ignore` is empty.
- Keep version intent, version-file preparation, and publication as distinct steps. Stable output must not reference a canary-only dependency version. Confirm every published dependency range resolves to an artifact on the same channel or to an already published compatible version.
- All four public release packages, `@deessejs/cli`, `@deessejs/ui`, `deesse`, and `@deessejs/drizzle-adapter`, start on pnpm's `canary` lane. A normal staging push preserves the lane configuration committed on staging, so graduated packages remain on stable. Manual workflow dispatch accepts explicit comma-separated `canary_packages` and `stable_packages`; reject duplicates, unknown names, and overlap. Selected packages are moved through the native canary preparation step; stable selections then move only to `main` and run native version preparation again. Unselected packages keep their staging lane. pnpm filtered release plans expand fixed groups and affected workspace dependency closure. Keep cross-package peer and optional peer ranges in mind because they do not form `workspace:` dependency edges. Never introduce a global Changesets prerelease mode.
- The rolling version branch is reconciled from the current staging tree with a normal fast-forward push. On first creation, the generated commit uses the exact current staging source as its parent, so no repository variable is needed to establish an initial baseline. On later runs, the observed branch head is rechecked immediately before commit creation and push; a source commit is recorded as a second parent when it is not already in the branch ancestry. Before a later run can update the branch, `scripts/verify-version-packages-branch-tree.mjs` reads the version commit's replay selections, verifies the exact source SHA is on current staging ancestry, and reconstructs that complete tree with pinned pnpm 12.30.0. Selection trailers only choose the native replay operation; they are not trusted as proof. Exact complete-tree equality remains mandatory for every generated commit. This covers all paths, the native ledger, manifests, changelogs, lockfile, and per-package lane output. A path allowlist is an additional check, not the proof. Forged metadata, a tampered tree, an incomplete history, or an unknown existing branch fails before a branch write.
- Version preparation uses the native `GITHUB_TOKEN` with only `Contents: write` and `Pull requests: write`. Do not add an App token, ruleset write permission, Administration permission, or `Actions: write` for this workflow. The token can push the generated version branch and create or update its PR. It cannot verify the ruleset bypass list.
- Repository owners must maintain an active ruleset named `Release package versions: Actions-owned branch`, targeting exactly `refs/heads/automation/version-packages` with no exclusions. Restrict creation, updates, and deletion, and block non-fast-forward updates. The only bypass actor should be the GitHub Actions integration, with no human or repository-role bypass. GitHub rulesets can target GitHub Apps, but this workflow cannot query the bypass list because the `GITHUB_TOKEN` permission model has no `rulesets` permission and GitHub withholds `bypass_actors` without ruleset write access. This owner-managed setting is not verified at runtime. All authorized workflows using `GITHUB_TOKEN` share the Actions integration identity, so the ruleset does not isolate this version workflow from another workflow that has write permission. The strict tree guard ensures this version workflow refuses unexpected branch content; it is not a substitute for owner-managed branch enforcement.
- If `automation/version-packages` already exists, the workflow accepts it only when its initial staging anchor and every generated commit are on current staging ancestry and every complete tree matches pinned pnpm reconstruction. A branch without that verifiable history fails closed. Recovery is an owner decision: preserve and inspect the observed head, then explicitly authorize the branch's retirement through the repository's normal owner-controlled branch-protection process before allowing a later ordinary run to create a fresh staging-anchored branch. The workflow never deletes or force-pushes an unknown branch, and no manually configured baseline is needed for normal first creation or updates.
- Pull request workflows triggered by a generated PR opened, synchronized, or reopened with `GITHUB_TOKEN` may require approval from a repository write user. Approve those checks for each generated update. This manual CI approval does not grant npm publication authority and does not change the separate exact-source artifact and publication workflow.

## Build and inspect the artifact

1. Run `.github/workflows/release-artifacts.yml` manually from staging or main with an exact ancestor source SHA. It uses Node 24, the root's exact pnpm 12.30.0 pin, and a frozen lockfile. The selected package names must be an explicit subset of the release allowlist.
2. Pack each candidate package using the repository's real pack path. Inspect the resulting tarball contents and packed manifest, not just the source manifest. Verify entry points, included files, declarations, licenses, and dependency ranges.
3. pnpm resolves `workspace:` and `catalog:` references for packed manifests. Inspect the resolved output and reject any unresolved pnpm-only protocol in a publishable tarball. A successful build or prune operation alone does not establish that the package is publishable.
4. Publish only by manually dispatching `.github/workflows/release.yml` with the artifact run ID, source SHA, and matching package set. The publisher accepts only a successful `workflow_dispatch` run of `release-artifacts.yml` whose recorded workflow path and head branch identify `staging` or `main`. It verifies the requested source SHA is an ancestor of both the artifact builder head and the publishing ref before checking out the source. It downloads the already-built tarballs, recomputes integrity, and never rebuilds selected artifacts.

## Protect publication

- Never grant publish credentials or OIDC publication permissions to untrusted pull request jobs. Separate validation of untrusted changes from trusted publication jobs, and give each job the minimum permissions it needs.
- Prefer GitHub Actions OIDC trusted publishing where the registry supports it. Verify the trusted publisher identity, workflow, repository, environment, and provenance emitted by the actual publish. Provenance supplements exact artifact and source verification; it does not replace them.
- Serialize publication through the workflow's global queued concurrency group. Do not cancel an in-flight or queued npm publication.
- Keep stable and prerelease tags and dependencies coherent. Verify registry dist-tags and published dependency availability before advancing a stable channel. Stable tarballs must not declare prerelease ranges. The publication workflow checks required runtime and peer ranges against npm; absent optional dependencies do not block publication. Bundled dependencies must be declared and present in the tarball, and a stable tarball cannot bundle a canary. A stable package may coexist with a canary artifact only when its required declared range resolves to an already published compatible stable dependency.
- Do not publish, tag, create a release, merge, or deploy unless the user explicitly authorized that action. A draft PR and green checks are not release authorization.

## Review checklist

- [ ] Exact source SHA, branch, channel, and explicit dependency-closed package allowlist are recorded.
- [ ] Required base/head history exists; affected candidates were checked against the allowlist.
- [ ] Changeset intent and global pre-release state were reviewed using current config semantics.
- [ ] Build and pack used pinned tools and a frozen lockfile.
- [ ] Packed manifests and tarball contents were inspected; workspace/catalog references resolve.
- [ ] The reviewed artifact checksum matches the artifact selected for publication.
- [ ] Checks apply to the exact SHA; no untrusted PR job can publish.
- [ ] OIDC identity, least-privilege permissions, provenance, tags, and channel dependencies are verified.
- [ ] Stateful publication is serialized with the actual GitHub concurrency behavior understood.
- [ ] Release result records source SHA, artifact checksums, package versions, channel, workflow run, and registry outcome.

## Current repository evidence

Current workflow facts are grounded in `.changeset/README.md`, `.changeset/config.json`, `pnpm-workspace.yaml`, `.github/workflows/version-packages.yml`, `.github/workflows/release-artifacts.yml`, `.github/workflows/release.yml`, `.github/workflows/cli-preview.yml`, and `.github/workflows/cli-publish-verify.yml`. Version preparation is native pnpm and uses `GITHUB_TOKEN` only for the rolling PR branch. Npm publication is manual and uses the immutable artifact run. Ordinary staging-to-main app promotion does not publish npm. Re-read these files because package eligibility and workflow behavior can change.

## References

- [pnpm versioning and release management](https://pnpm.io/versioning)
- [pnpm release lanes](https://pnpm.io/cli/lane)
- [pnpm 12.30.0 version planner source](https://github.com/pnpm/pnpm/tree/v12.30.0/pnpm/crates/versioning/src/plan)
- [pnpm 12.30.0 lane command source](https://github.com/pnpm/pnpm/blob/v12.30.0/pnpm/crates/cli/src/cli_args/lane.rs)
- [pnpm 12.30.0 release notes](https://pnpm.io/blog/releases/12.30.0)
- [Turborepo query reference](https://turbo.build/repo/docs/reference/query)
- [Turborepo prune reference](https://turbo.build/repo/docs/reference/prune)
- [Changesets configuration](https://github.com/changesets/changesets/blob/main/docs/config-file-options.md)
- [GitHub Actions concurrency](https://docs.github.com/en/actions/using-jobs/using-concurrency)
- [GitHub Actions automatic token authentication and permissions](https://docs.github.com/en/actions/security-for-github-actions/security-guides/automatic-token-authentication)
- [GitHub Actions workflow event behavior for `GITHUB_TOKEN`](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow)
- [Creating repository rulesets and bypass lists](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)
- [GitHub REST API rules, including effective branch rules and repository rulesets](https://docs.github.com/en/rest/repos/rules)
- [GitHub Actions OIDC](https://docs.github.com/en/actions/concepts/security/openid-connect)
- [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/)
- [npm provenance](https://docs.npmjs.com/generating-provenance-statements/)
- [pnpm RFC 042 proposal](https://app.nuclino.com/t/b/0a471099-41cf-49ae-b95b-750639105a89?n)
