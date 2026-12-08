---
name: product-release
description: Classify DeesseJS staging work, package releases, main promotions, and roadmap-backed product releases. Prepare English product release drafts without publishing them.
---

# Product releases and promotion intent

Use this skill when preparing a package release, promoting reviewed work to `main`, or deciding whether a public product release note is warranted. Read the current [Changesets guide](../../../.changeset/README.md), [release workflow](../../../.github/workflows/release.yml), [content collection](../../../apps/web/content-collections.ts), and [feed generator](../../../packages/content/scripts/generate-feeds.mjs) before relying on release behavior. Repository code and CI define current mechanics. The roadmap and release policy live in the DeesseJS Nuclino workspace; verify the specific milestone and readiness evidence there. Never infer a roadmap commitment from implementation work or package versioning.

## Classify the work

| Work | What to do |
| --- | --- |
| Normal feature or maintenance work | Start from current `staging`, open a reviewed PR to `staging`, and follow the owning package instructions. A staging merge is not a product announcement. |
| Changesets package release preparation | Add a Changeset when an existing public package surface changes. Prepare package manifest versions through the established version-preparation flow. Changesets and SemVer remain authoritative for package versions and npm publication. A package minor is not a product announcement. |
| Routine promotion to `main` | Declare `deploy-only` in the PR body. This moves reviewed code through the production deployment path without asserting a product milestone or preparing a public release article. |
| Product release | Declare `product-release` only for an explicitly identified roadmap milestone with its theme, user journey, readiness criteria, and verified completion. V1 is the product launch baseline. V1.x needs a distinct theme, explicit user journey, and readiness criteria. Do not select or promise a milestone on the team's behalf. |

Routine or internal work does not need an editorial article. Completing baseline work, including removing a template before launch, does not by itself warrant one. A feature being useful, a package version changing, or a deploy reaching production is not sufficient evidence for a product release.

## Promotion declaration

For PRs targeting `main`, edit the release-intent block in the pull request description. Keep one field per line and use these exact keys:

```text
<!-- release-intent:start -->
Release intent: deploy-only
Product version: none
Roadmap milestone: none
Editorial draft: none
<!-- release-intent:end -->
```

For a roadmap-backed product release, use the already approved SemVer product version, the agreed milestone identifier, and the exact draft path:

```text
<!-- release-intent:start -->
Release intent: product-release
Product version: <approved-product-version>
Roadmap milestone: <approved-milestone-id>
Editorial draft: packages/content/src/release-drafts/<approved-product-version>.mdx
<!-- release-intent:end -->
```

The example version and milestone are placeholders, not commitments. Replace them with values already agreed by the product owner. The promotion validator checks that the declaration is unambiguous and matches one draft, and that the version is not already in the public release collection. It does not decide whether a roadmap item is approved, whether readiness criteria are met, or whether the product is ready to announce. Those remain review and release-owner decisions. Intent is read as data from the PR body. Edits to the PR body must rerun the `Product promotion intent` check.

The workflow is validation evidence. Adding workflow YAML does not make the check a required merge gate. If GitHub must block a main promotion until it passes, a repository administrator must separately add the check to the applicable ruleset or branch protection configuration. Do not change that configuration in this task. The main-targeted workflow reads its validator from the base branch and treats the proposed head as data, while the staging-targeted workflow runs only the fixture suite. This lets a staging PR exercise the fixtures without running a main promotion check.

## Prepare a product release draft

Create an English MDX draft at `packages/content/src/release-drafts/<version>.mdx`. This directory is intentionally outside `packages/content/src/releases/`, the public Content Collections input and RSS generator input. Keep it there through the production deployment and confirmation. Do not add, edit, or remove files under the public release collection in the production promotion PR. The promotion validator compares that directory with the main base and rejects changes.

Write for the person using the product. Lead with the outcome and explain:

- What they can now do, and which user journey changed.
- How to use it, with a concise command, screen path, or example when useful.
- Who can use it and when it is available. State limits and prerequisites plainly.
- What changed in behavior, with a visual or concrete example when that helps the reader verify it.
- What was verified, linking to current documentation, product behavior, or implementation evidence. Do not use a PR list as the article.

Keep the draft accurate to the current product. Do not invent dates, availability, pricing, compatibility, roadmap promises, version numbers, or completion claims. Use only a version and milestone already approved for this product release. Package version changes belong in Changesets and package release notes; do not copy them into a product announcement unless they are relevant to the user outcome.

Use the existing release article fields as the eventual publishing shape:

```mdx
---
title: A reader-focused title
description: A concise summary of the user outcome.
version: <approved-product-version>
milestone: <approved-milestone-id>
date: YYYY-MM-DD
authors: [author-handle]
categories: [added]
---

Explain the shipped user outcome, how to use it, and verified availability.
```

`version` and `milestone` identify the draft for the promotion check. Before publication, reconcile the other fields with the current release schema in `apps/web/content-collections.ts`. Keep factual citations close to claims. Use stable documentation or product links, and link code or configuration when that is the most useful evidence.

## Verification, handoff, and publication

Before handing off a draft, check it against the implementation and roadmap milestone. Confirm the named user journey works, the stated availability is true, the examples are valid, and the article contains no unverified promises. Record relevant verification and any remaining manual checks in the PR. CI validation of promotion metadata is not product behavior verification.

At release handoff, include the approved milestone, readiness evidence, draft path, product and package versions as separate concepts, what CI verified, what still needs human verification, and the production confirmation step. Do not publish, schedule, tag, or announce externally as part of draft preparation.

After the production deployment is confirmed and the release owner authorizes publication, publish in a later, explicit content change by moving the approved article into `packages/content/src/releases/<version>.mdx` and updating its metadata to satisfy the public schema. That later step intentionally makes the article visible on the site and in RSS. Confirm the deployment before treating the article as published. Never automate this publication from the promotion workflow.

## Sources and current product evidence

- [Changesets guide](../../../.changeset/README.md): package bump rules, canary and stable channels, and version preparation.
- [Release workflow](../../../.github/workflows/release.yml): current channel selection and package publication behavior.
- [Release content schema](../../../apps/web/content-collections.ts): public release fields and rendering collection.
- [Feed generator](../../../packages/content/scripts/generate-feeds.mjs): RSS source directory.
- [Managed releases guide](../../../apps/docs/content/docs/managed-releases.mdx): a user-facing example of the existing managed template and block release journey.
- DeesseJS Nuclino roadmap and the specific approved milestone: authoritative for product scope and readiness. Confirm them during the work; do not infer missing decisions.
