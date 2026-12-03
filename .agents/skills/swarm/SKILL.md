---
name: swarm
description: Coordinate DeesseJS work across independently partitionable research or implementation slices when the current Codex session exposes suitable agent tools. Keep one integration owner and prevent shared-file conflicts.
---

# Swarm

Use parallel workers only when work can be partitioned cleanly and the available agent tools materially reduce time or improve coverage. Do not parallelize a task merely because it is nontrivial. Do not run duplicate implementations under the name of coverage.

## Plan

1. Define the outcome, completion criteria, and integration owner. Split the work into independent slices with explicit file or research boundaries, shared contracts, and a requested result format.
2. Check which subagent or delegation tools are actually available in this Codex session. Use only their documented capabilities. Do not assume Cursor Task APIs, model settings, background mode, or worktree isolation.
3. For implementation, use separate writable worktrees only if the available tool explicitly provides them. Otherwise delegate read-only research or non-overlapping edits with clear file ownership. Do not let multiple workers write the same file or shared branch concurrently.
4. Give each worker a self-contained brief: goal, exact scope, constraints, dependencies, expected output, and verification relevant to its slice. Identify shared decisions that the integration owner must settle.

## Integrate

1. Collect each result and note omissions or unavailable workers. Treat a missing result as a gap, not a pass.
2. The integration owner reviews all proposed changes, resolves cross-slice contracts, reconciles conflicts, and verifies the combined artifact against the original scope. Do not paste raw worker output as the final result.
3. Report the slices completed, material findings or changes, verification, and any gaps.

## Single-agent fallback

If the session has no suitable delegation capability, partition the checklist and work through independent slices sequentially. If safe parallel writes cannot be isolated, keep implementation writes with the integration owner and use no delegated writers. Be clear that the work was done by one agent. Do not simulate worker results or claim independent review.
