---
name: tdd
description: Guide test-first implementation and regression testing for DeesseJS when the user asks for TDD or regression coverage, or a bug has a clear, cheap executable test path.
---

# Test-driven development

Use this workflow only when the user asks for TDD, test-first implementation, or regression coverage, or when fixing a bug with a clear and cheap executable test path. A test path is cheap when it uses existing deterministic test infrastructure and reaches the faulty behavior without a costly environment or brittle mock setup.

For ordinary feature work, choose tests from task risk, changed contracts, and repository precedent. Do not load this skill or force a red-green ritual just because code is changing.

## Choose the test

Read root `AGENTS.md`, the owning workspace's `AGENTS.md`, package scripts, and the nearest existing tests. Select the narrowest level that proves the user-visible or contract behavior:

- Pure logic: a focused unit test in the workspace's existing unit-test layout.
- Component behavior: the closest established component or unit test, including rendered output or interaction when that is the behavior at risk.
- API, persistence, or integration boundaries: an integration test at the repository boundary that owns the behavior. Do not replace the real boundary with mocks when the contract depends on it.
- Complete browser journey: the existing Playwright E2E suite for `apps/web` or the workspace's established E2E runner.
- CLI behavior: prefer its unit, integration, or contract suite as appropriate; use `apps/cli`'s Vitest E2E suite when process, filesystem, or network-facing behavior is part of the regression.

Use existing package scripts, fixtures, and test utilities. Common examples include `pnpm --filter @workspace/api test:run`, `pnpm --filter @workspace/database test:run`, `pnpm --filter web test:e2e`, and the CLI's `test:e2e` or focused `test:e2e:init` script. Confirm the current workspace script and the CI workflow that invokes it. Do not run these suites in a local T3 worktree; GitHub CI owns suite execution, including focused tests.

## Red, change, green

1. State the observable failure or missing behavior and the smallest test that captures it.
2. Add or adapt that test. Use code and failure evidence to show why it covers the regression; do not execute the suite in a local T3 worktree.
3. Make the smallest implementation change that satisfies the behavior. Keep the test focused on the contract rather than internal structure.
4. Confirm the relevant CI workflow invokes the test and report its result on the PR head. If CI has no relevant coverage, report the gap rather than waiving the test or changing CI under unrelated authorization.
5. Report exact test changes and CI evidence. If CI has not run or is incomplete, say so; do not claim a fail-before or pass-after result that was not observed.

Do not introduce a brittle mock, a new test harness, or an expensive environment solely to demonstrate red-green. If CI has not run, explain that the result is pending and state what remains unverified. If CI fails for an unrelated reason, record that baseline instead of presenting it as regression evidence.
