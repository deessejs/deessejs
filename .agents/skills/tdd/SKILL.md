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

Use existing package scripts, fixtures, and test utilities. Common examples include `pnpm --filter @workspace/api test:run`, `pnpm --filter @workspace/database test:run`, `pnpm --filter web test:e2e`, and the CLI's `test:e2e` or focused `test:e2e:init` script. Confirm the current workspace script before running it.

## Red, change, green

1. State the observable failure or missing behavior and the smallest test that captures it.
2. Add or adapt that test, then run only the focused test command. Confirm it fails for the expected assertion or behavior, not because setup or the test harness is broken.
3. Make the smallest implementation change that satisfies the behavior. Keep the test focused on the contract rather than internal structure.
4. Rerun the same test and confirm it passes. Run broader relevant checks when the change affects additional callers, contracts, or boundaries.
5. Report the exact fail-before and pass-after evidence. Distinguish an intended failing assertion from test-runner or environment failures.

Do not introduce a brittle mock, a new test harness, or an expensive environment solely to demonstrate red-green. If a reliable fail-before run is impractical, explain why, use the closest executable verification, and state what it proves and what remains unverified. If a test fails before the change for an unrelated reason, record that baseline instead of presenting it as regression evidence.
