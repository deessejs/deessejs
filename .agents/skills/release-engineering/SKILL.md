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
- Respect Changesets `fixed`, `linked`, and `ignore` semantics when present. A fixed group moves together; a linked group shares a version line; ignored packages have special dependency-update restrictions. Read the actual config before calculating outcomes. DeesseJS currently has no configured fixed/linked groups and `ignore` is empty.
- Keep version intent, version-file preparation, and publication as distinct steps. Stable output must not reference a canary-only dependency version. Confirm every published dependency range resolves to an artifact on the same channel or to an already published compatible version.
- `@deessejs/cli` uses the `canary` lane. Other allowlisted packages use the stable lane. Version preparation runs through one rolling PR; use the explicit graduation input to move the CLI to the `main` lane. Never introduce a global Changesets prerelease mode.
- The rolling version branch is reconciled from the current staging tree and updated with an ordinary fast-forward push. Never infer ownership from Git author fields, commit messages, or path restrictions, and never force-push over a version branch head. A ref that changes after observation must fail closed for a later retry.
- The rolling branch requires an active exact-target ruleset for `refs/heads/automation/version-packages`, with creation, update, deletion, and non-fast-forward rules, and only the Release Automation GitHub App as bypass actor. The workflow checks the ruleset and GitHub's effective branch rules through the REST API. GitHub documents that `Get a repository ruleset` omits `bypass_actors` unless the requester has write access to that ruleset. The current workflow token requests `Contents: write`, `Pull requests: write`, and `Rulesets: read`; GitHub documentation does not establish that `Contents: write` grants ruleset write access. The verifier fails closed when `bypass_actors` is omitted. Therefore `Rulesets: read` alone is not evidence that the bot-only bypass can be verified, and this feature must not be described as ready until a supported read path exposes that field.
- Repository owner setup uses the existing `RELEASE_AUTOMATION_APP_ID` and `RELEASE_AUTOMATION_APP_PRIVATE_KEY`. `Rulesets: read` is the documented permission to call the read endpoint, but it does not resolve the separate bypass-field visibility condition. Do not grant `Rulesets: write` to the release workflow token: it would let the same automation change the protection it relies on. Do not grant Administration write. A manual owner review can attest the initial policy, but it cannot detect later bypass-list drift and is not equivalent to the workflow's automatic verification. Configure repository variables `RELEASE_AUTOMATION_RULESET_ID` and `RELEASE_AUTOMATION_BRANCH_BASELINE_SHA` only after an acceptable visibility path is established. Do not add a human, repository-role, organization-admin, or emergency actor to the ruleset bypass list. Handle emergency changes by an explicitly approved, audited ruleset administration action, then restore and verify the bot-only policy.
- Before enabling automation, create and activate a repository branch ruleset named `Release package versions: bot-owned branch`, with target `branch`, include exactly `refs/heads/automation/version-packages`, no exclusions, the four rules above, and one `Integration` bypass actor whose ID is the configured App ID with mode `always`. The ruleset must be active before the first bot write. If the ref already exists, inspect its complete commit history and tree after activation and set `RELEASE_AUTOMATION_BRANCH_BASELINE_SHA` to its exact full current head SHA. A one-time `workflow_dispatch` with `bootstrap_version_branch=true` then requires the observed ref to equal that baseline exactly. Without the explicit dispatch and exact match, an existing branch fails closed. Resolve or remove any human content before adoption; the workflow's prepared version tree is authoritative after the owner has reviewed the exact baseline.
- If the ref does not exist, set the baseline to a full staging commit that is an ancestor of the first release source. The active ruleset governs its creation. The first bot-created commit records the baseline trailer; later runs require that bootstrap commit in first-parent history and require the baseline to remain an ancestor. No baseline is inferred from author text or the branch marker alone. The code cannot prove when an owner configured a baseline variable, so exact-head review and activation order are owner setup evidence, not an automatic GitHub guarantee.

## Build and inspect the artifact

1. Run `.github/workflows/release-artifacts.yml` manually from staging or main with an exact ancestor source SHA. It uses Node 24, the root's exact pnpm 12.30.0 pin, and a frozen lockfile. The selected package names must be an explicit subset of the release allowlist.
2. Pack each candidate package using the repository's real pack path. Inspect the resulting tarball contents and packed manifest, not just the source manifest. Verify entry points, included files, declarations, licenses, and dependency ranges.
3. pnpm resolves `workspace:` and `catalog:` references for packed manifests. Inspect the resolved output and reject any unresolved pnpm-only protocol in a publishable tarball. A successful build or prune operation alone does not establish that the package is publishable.
4. Publish only by manually dispatching `.github/workflows/release.yml` with the artifact run ID, source SHA, and matching package set. It downloads the already-built tarballs, recomputes integrity, and never rebuilds selected artifacts.

## Protect publication

- Never grant publish credentials or OIDC publication permissions to untrusted pull request jobs. Separate validation of untrusted changes from trusted publication jobs, and give each job the minimum permissions it needs.
- Prefer GitHub Actions OIDC trusted publishing where the registry supports it. Verify the trusted publisher identity, workflow, repository, environment, and provenance emitted by the actual publish. Provenance supplements exact artifact and source verification; it does not replace them.
- Serialize publication through the workflow's global queued concurrency group. Do not cancel an in-flight or queued npm publication.
- Keep stable and prerelease tags and dependencies coherent. Verify registry dist-tags and published dependency availability before advancing a stable channel. Do not let a stable artifact point to a canary version.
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

Current workflow facts are grounded in `.changeset/README.md`, `.changeset/config.json`, `pnpm-workspace.yaml`, `.github/workflows/version-packages.yml`, `.github/workflows/release-artifacts.yml`, `.github/workflows/release.yml`, `.github/workflows/cli-preview.yml`, and `.github/workflows/cli-publish-verify.yml`. Version preparation is native pnpm. Npm publication is manual and uses the immutable artifact run. Ordinary staging-to-main app promotion does not publish npm. Re-read these files because package eligibility and workflow behavior can change.

## References

- [pnpm versioning and release management](https://pnpm.io/versioning)
- [pnpm release lanes](https://pnpm.io/cli/lane)
- [pnpm 12.30.0 release notes](https://pnpm.io/blog/releases/12.30.0)
- [Turborepo query reference](https://turbo.build/repo/docs/reference/query)
- [Turborepo prune reference](https://turbo.build/repo/docs/reference/prune)
- [Changesets configuration](https://github.com/changesets/changesets/blob/main/docs/config-file-options.md)
- [GitHub Actions concurrency](https://docs.github.com/en/actions/using-jobs/using-concurrency)
- [GitHub REST API rules, including effective branch rules and repository rulesets](https://docs.github.com/en/rest/repos/rules)
- [GitHub Actions OIDC](https://docs.github.com/en/actions/concepts/security/openid-connect)
- [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/)
- [npm provenance](https://docs.npmjs.com/generating-provenance-statements/)
- [pnpm RFC 042 proposal](https://app.nuclino.com/t/b/0a471099-41cf-49ae-b95b-750639105a89?n)
