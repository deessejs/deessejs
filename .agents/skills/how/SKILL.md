---
name: how
description: Explain how current DeesseJS code behaves, where a capability belongs, or how a flow is wired. Use for code walkthroughs, ownership and layering questions, and a senior engineer's implementation mental model. Read-only.
---

# How

Explain the current implementation from repository evidence. The source of truth is the code and configuration at the active checkout. Do not infer current behavior from memory, issue text, or a design document when the implementation can be read.

## Investigation

1. Read root `AGENTS.md` and `WORKSPACES.md`. Identify the owning workspace and read its `AGENTS.md` before interpreting its conventions.
2. For nontrivial navigation, query CodeGraph exploration, callers, callees, impact, or tests early. Verify results against source and tests. If CodeGraph is unavailable or the worktree is unindexed, state that and use `rg`, `rg --files`, and direct reads.
3. Find the actual entry point, then trace the control and data flow through relevant callers and consumers. Follow contracts and boundaries across workspaces where needed. Read relevant tests and docs to compare intended and covered behavior with the implementation.
4. Identify edge cases, failure paths, state transitions, and gaps in test coverage that matter to the question. Do not run tests or mutate state unless separately asked.
5. Cite paths and line numbers for implementation claims. Separate what the code does from what tests or docs claim. Mark unresolved behavior and assumptions explicitly.

## Answer

Give a senior engineer a usable mental model, not just a symbol list. Include the relevant entry points, flow, contracts, tests, edge cases, and ownership. Explain uncertainty and any evidence you could not access. Keep the scope tied to the question. This skill is read-only.
