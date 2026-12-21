# Build

Use this playbook for authorized implementation work. Keep the change within the user's scope and route only to the workflow that improves the result. Cleanup tools are intentionally outside this playbook.

For user-facing documentation in `apps/docs`, route through [Documentation](documentation.md). Start at the requested stage: a narrow correction to a named page can go directly to authoring, while a new area usually needs an information architecture map and a page outline first. The docs playbook owns stop points. Do not infer authorization for later stages from a request that asks only for a map, outline, or review.

## Implementation path

1. Read root `AGENTS.md` and the owning workspace guide. Inspect the current behavior, relevant tests, and package scripts before changing code.
2. For new or changed user-facing behavior, first draft or update its Nuclino product specification using the [Product Design entry point](../../product-design/SKILL.md) and the [GitHub spec template](https://github.com/github/spec-kit/blob/main/templates/spec-template.md). Capture actual placement, scope, user flows, and observable acceptance. Reuse the existing feature spec. If Nuclino cannot be verified or reached, provide the draft for review and report the blocker; do not guess a destination. Then use the [Design playbook](design.md) for nontrivial interface, state ownership, package boundary, or architecture decisions. Technical constraints that would change specified behavior must be escalated and resolved in the product spec before implementation. Behavior-preserving fixes and refactors need no new spec. Continue implementation after the design is clear because the user's implementation request already authorizes it.
3. On T3 VPS worktrees, local validation is source inspection, `git diff` sanity, and the pnpm commands the root `AGENTS.md` VPS rule permits. Tests and typechecks, including wrapper scripts that run them, run only in GitHub Actions, and do not start a dev command. GitHub Actions runs tests, builds, and checks through the existing workflows. Do not edit scripts or workflow files to make a check pass, and do not disable or bypass checks. If the change needs regression coverage, write or update the tests and confirm that an existing CI workflow runs them. If CI has no relevant coverage, report the gap instead of waiving the tests.
4. If the user asks for TDD, test-first work, or regression coverage, or the task is a bug with a clear, cheap executable test path, use [TDD](../../tdd/SKILL.md). Otherwise skip TDD while still adding or updating the tests appropriate to the task.
5. For implementation or review that touches `.ts` or `.tsx`, read [TypeScript best practices](../../typescript-best-practices/SKILL.md). Follow the owning workspace's compiler, runtime, and schema conventions.
6. Make the smallest complete change and report the exact source and Git inspection performed. Do not start a local app on a T3 VPS. When product behavior genuinely needs manual evidence, use a lightweight browser check against an already available preview; do not install, start, or build an app for that check. Skip browser evidence for documentation-only changes and report when behavior remains unverified. Report checks left to CI and any coverage gap.

## Keep the implementation on one live PR

For work intended to land through a PR, open a draft toward the intended development branch as soon as the branch contains a coherent first useful diff. The diff must communicate the real goal and establish reviewable progress; do not open an empty placeholder PR. Do this before exhaustive implementation or verification, then use that PR as the live work record: describe what is complete and incomplete, push incremental commits to it, read CI and GitHub feedback for the matching head, and update the PR description with current verification and remaining scope. Keep it a draft until the existing readiness and review gates pass. Human merge authority remains separate from implementation and review.

If work is paused before a coherent useful diff exists, leave it unsubmitted and report the concrete next step. If an open PR already tracks the same work, continue that PR rather than creating a duplicate. Apply the repository's existing branch, base, template, labels, and review requirements in [Opening PR](opening-pr.md); this timing rule does not replace them.

## Conditional steps

Explain a skipped workflow only when that skip changes the expected coverage or outcome. TDD is not a substitute for choosing suitable test coverage. Design, TDD, and TypeScript guidance solve different problems and are not an automatic sequence for every request.
