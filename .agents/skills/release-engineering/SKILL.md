---
name: release-engineering
description: Plan, validate, and review safe package releases in DeesseJS. Use for release scope, version intent, artifact construction, publication, provenance, or release workflow changes.
---

# Release engineering

Use this skill when preparing or reviewing a release. It documents operating guidance; it does not authorize publishing, changing release configuration, or adopting a proposed migration. For DeesseJS, read the root `AGENTS.md`, `.changeset/README.md`, `.changeset/config.json`, `package.json`, `pnpm-workspace.yaml`, `turbo.json`, and the relevant release workflows before acting. Treat those files as the source of current behavior.

## Establish the release boundary

1. Name the source branch, exact commit SHA, release channel, and intended packages. Determine whether the request is a preview, canary, prerelease, or stable release. Do not infer one channel from another.
2. Derive the publish set from an explicit allowlist of public packages, then close it over runtime, peer, optional, and bundled dependencies that must be published or already available. Verify dependency order and peer ranges. A Turbo task graph, `turbo prune`, package directory, or package manager workspace membership is not proof of publication scope.
3. Use Turbo's affected-package query only to identify candidate workspaces. Supply explicit base and head revisions and ensure the checkout has the required Git history. Check the command's output against the release allowlist. Task inputs and cache dependencies describe work and invalidation; they do not define package publication boundaries.
4. Keep preview artifacts separate from npm channels. `pkg-pr-new` produces commit-specific install previews for review. It does not create a numbered npm canary or stable release. Never publish untrusted pull request code or artifacts.

## Record version intent

- In this repository today, Changesets records consumer-facing bump intent for public package changes. Follow `.changeset/README.md`, the configured `baseBranch`, changelog and private-package behavior, and the repository's validator. Check `changeset status` against the repository-global pre-release state before version preparation; do not assume a PR-local view captures all pending changesets.
- Respect Changesets `fixed`, `linked`, and `ignore` semantics when present. A fixed group moves together; a linked group shares a version line; ignored packages have special dependency-update restrictions. Read the actual config before calculating outcomes. DeesseJS currently has no configured fixed/linked groups and `ignore` is empty.
- Keep version intent, version-file preparation, and publication as distinct steps. Stable output must not reference a canary-only dependency version. Confirm every published dependency range resolves to an artifact on the same channel or to an already published compatible version.
- pnpm's native release management is a possible future direction, not an adopted DeesseJS workflow. Current pnpm documentation describes per-package release lanes, fixed groups, filtered version plans, dry runs, a per-project ledger, branch merge-back, and shared change intents. RFC 042 is the proposal context. Validate the exact pinned pnpm release and behavior before recommending adoption: pnpm 11.13 introduced release management, and the 12.30.0 notes include fixes for mixed-package intent cleanup. Do not change `packageManager`, install a pnpm version, or migrate release state as part of this guidance.

## Build and inspect the artifact

1. Build from the exact source SHA in a clean, locked environment. Pin tool versions and use the repository's supported Node and pnpm versions. Preserve full Git history when version calculation, tags, or affected queries require it.
2. Pack each candidate package using the repository's real pack path. Inspect the resulting tarball contents and packed manifest, not just the source manifest. Verify entry points, included files, declarations, licenses, and dependency ranges.
3. pnpm resolves `workspace:` and `catalog:` references for packed manifests. Inspect the resolved output and reject any unresolved pnpm-only protocol in a publishable tarball. A successful build or prune operation alone does not establish that the package is publishable.
4. Publish the exact inspected tarball. Record its checksum and bind the artifact, source SHA, workflow run, and release metadata together. Do not rebuild after review and silently publish a different artifact.

## Protect publication

- Never grant publish credentials or OIDC publication permissions to untrusted pull request jobs. Separate validation of untrusted changes from trusted publication jobs, and give each job the minimum permissions it needs.
- Prefer GitHub Actions OIDC trusted publishing where the registry supports it. Verify the trusted publisher identity, workflow, repository, environment, and provenance emitted by the actual publish. Provenance supplements exact artifact and source verification; it does not replace them.
- Serialize stateful publication per release channel or ref. For non-idempotent publishes, queue work rather than canceling an in-flight publish. GitHub Actions concurrency groups retain at most one running and one pending run; a newer pending run replaces the older pending run. If every release must be retained, use an explicit queue or release ledger and verify it, rather than assuming concurrency is an unbounded FIFO queue.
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

The current workflow facts are grounded in `.changeset/README.md`, `.changeset/config.json`, `.github/workflows/release.yml`, `.github/workflows/cli-preview.yml`, `.github/workflows/cli-publish-verify.yml`, and `.github/workflows/changesets-check.yml`. In particular, DeesseJS uses Changesets today, stable packages are published from the release workflow, and the staging canary path currently publishes the CLI. Re-read the workflows because release behavior and package eligibility can change.

## References

- [pnpm versioning and release management](https://pnpm.io/versioning)
- [pnpm release lanes](https://pnpm.io/cli/lane)
- [pnpm 12.30.0 release notes](https://pnpm.io/blog/releases/12.30.0)
- [Turborepo query reference](https://turbo.build/repo/docs/reference/query)
- [Turborepo prune reference](https://turbo.build/repo/docs/reference/prune)
- [Changesets configuration](https://github.com/changesets/changesets/blob/main/docs/config-file-options.md)
- [GitHub Actions concurrency](https://docs.github.com/en/actions/using-jobs/using-concurrency)
- [GitHub Actions OIDC](https://docs.github.com/en/actions/concepts/security/openid-connect)
- [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/)
- [npm provenance](https://docs.npmjs.com/generating-provenance-statements/)
- [pnpm RFC 042 proposal](https://app.nuclino.com/t/b/0a471099-41cf-49ae-b95b-750639105a89?n)
