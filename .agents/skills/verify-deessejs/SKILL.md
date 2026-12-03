---
name: verify-deessejs
description: Select and report evidence for DeesseJS product behavior. Use for user-visible functional proof, not as a substitute for PR checks or architecture review.
---

# Verify DeesseJS behavior

Choose proof from the requested outcome, contract, and risk. First read [Local App Agent](../local-app-agent/SKILL.md) and [Local agent worktrees](../../../docs/local-agent-worktrees.md). They own setup, readiness, browser, CLI, isolation, credentials, tests, and cleanup. Follow those instructions without copying their setup procedure here. Stop if setup is unsafe or unavailable and report the gap.

Use the [feature map](features/README.md) to select relevant user journeys. Its current entries are candidates, not verified coverage. Do not mark a flow verified without personally executing it and recording the exact evidence.

## Evidence selection

- CLI: run the real command in a supported local project and inspect its output and resulting state.
- UI: use the real route and user action. Wait for hydration and relevant requests, then inspect the settled page state and visible result.
- API: record the request/response and verify the persistent effect when the contract promises one.
- Migration: inspect representative state before and after applying the migration in an isolated database.
- Performance: route to [benchmark-checklist](../benchmark-checklist/SKILL.md) only for a performance change.
- Broad indirect effects: use [blast-radius](../blast-radius/SKILL.md) when changed code can affect callers or data beyond the direct path.
- High-impact formal properties: use [formal verification creation](../create-formal-verification-skill/SKILL.md) or [maintenance](../maintain-formal-verification-skill/SKILL.md) only when requested or warranted by races, retries, state machines, provisioning, or authorization.

For every run record exact commands/actions, environment scope, observed facts, resulting state, and artifacts such as screenshots or logs with secrets removed. If not executed, say **inconclusive** and explain why. Do not infer product proof from lint, typecheck, unit tests, or green CI. Those are PR checks. Architecture audits are separate reasoning about ownership, boundaries, and invariants.

## Feature map maintenance

Add or update a feature entry only after inspecting its current implementation and confirming Local App Agent has a supported way to drive it. Mark its status as candidate, live-verified with dated evidence, or limited. For broad map maintenance use [maintain-verification-skill](../maintain-verification-skill/SKILL.md).
