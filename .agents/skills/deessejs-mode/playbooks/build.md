# Build

Use this playbook for authorized implementation work. Keep the change within the user's scope and route only to the workflow that improves the result. Cleanup tools are intentionally outside this playbook.

For user-facing documentation in `apps/docs`, route through [Documentation](documentation.md). Start at the requested stage: a narrow correction to a named page can go directly to authoring, while a new area usually needs an information architecture map and a page outline first. The docs playbook owns stop points. Do not infer authorization for later stages from a request that asks only for a map, outline, or review.

## Implementation path

1. Read root `AGENTS.md` and the owning workspace guide. Inspect the current behavior, relevant tests, and package scripts before changing code.
2. If the task requires a nontrivial interface, state ownership, package boundary, or architecture decision, use the [Design playbook](design.md) first. Continue implementation after the design is clear because the user's implementation request already authorizes it. Skip Design for a clear local change.
3. Use local preflight only: lint and typecheck scoped to the changed workspace or package, plus formatting and diff sanity. Do not run automated test suites, including focused tests, or full builds in a local T3 worktree. GitHub CI owns those checks. Do not default to a repo-wide typecheck. If the change needs regression coverage, write or update the tests and confirm that CI runs them. If CI has no relevant coverage, report the gap instead of waiving the tests.
4. If the user asks for TDD, test-first work, or regression coverage, or the task is a bug with a clear, cheap executable test path, use [TDD](../../tdd/SKILL.md). Otherwise skip TDD while still adding or updating the tests appropriate to the task.
5. For implementation or review that touches `.ts` or `.tsx`, read [TypeScript best practices](../../typescript-best-practices/SKILL.md). Follow the owning workspace's compiler, runtime, and schema conventions.
6. Make the smallest complete change and report exact local preflight commands and evidence. Launch the minimum local app only when needed to validate the changed user journey or capture requested UI evidence; an app launch is functional validation, not permission to run a local automated test suite. Report checks left to CI and any coverage gap.

## Keep the implementation on one live PR

For work intended to land through a PR, open a draft toward the intended development branch as soon as the branch contains a coherent first useful diff. The diff must communicate the real goal and establish reviewable progress; do not open an empty placeholder PR. Do this before exhaustive implementation or verification, then use that PR as the live work record: describe what is complete and incomplete, push incremental commits to it, read CI and GitHub feedback for the matching head, and update the PR description with current verification and remaining scope. Keep it a draft until the existing readiness and review gates pass. Human merge authority remains separate from implementation and review.

If work is paused before a coherent useful diff exists, leave it unsubmitted and report the concrete next step. If an open PR already tracks the same work, continue that PR rather than creating a duplicate. Apply the repository's existing branch, base, template, labels, and review requirements in [Opening PR](opening-pr.md); this timing rule does not replace them.

## Conditional steps

Explain a skipped workflow only when that skip changes the expected coverage or outcome. TDD is not a substitute for choosing suitable test coverage. Design, TDD, and TypeScript guidance solve different problems and are not an automatic sequence for every request.
