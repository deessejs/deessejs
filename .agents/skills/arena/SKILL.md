---
name: arena
description: Compare genuinely uncertain, structurally different designs for a DeesseJS task against explicit criteria. Use when one design pass could lock in the wrong architecture. Do not use for parallel duplicate implementation.
---

# Arena

Use an arena only when materially different designs deserve independent comparison. It is for design candidates, not for asking several workers to implement the same feature.

## Frame

1. State the decision, the artifact to compare, and the constraints each candidate must honor. Ground the brief in current source, relevant contracts, and recorded rationale.
2. Set three to six concrete criteria that distinguish success for this decision, such as ownership clarity, compatibility, caller burden, migration cost, and ability to test the behavior. Use only criteria that matter to the task.
3. Decide whether independent candidates add useful signal. If the alternatives are already clear or differ only cosmetically, use [architect](../architect/SKILL.md) directly.

## Generate and compare

1. Inspect the delegation or subagent capabilities exposed by the current Codex session. If they support separate independent outputs, ask each candidate for a design sketch against the same brief. Do not assume provider-specific APIs, model choices, background execution, or isolated worktrees.
2. Keep candidate outputs separate. Request data/state shapes, ownership, boundaries, interfaces, migration consequences, and rationale. Candidates must not edit the shared working tree or each other's output.
3. If suitable delegation or isolation is unavailable, compare two or more materially different designs sequentially yourself. Label these as alternatives from one investigator, not independent reviews.
4. Evaluate each candidate against the stated criteria and repository constraints. Choose a coherent base, then carry forward only useful ideas from other candidates. Do not average incompatible designs or claim consensus without evidence.
5. Verify the selected design against current callers, contracts, and constraints. Cite source evidence and explain any remaining uncertainty.

## Boundary

For a design-only request, return the comparison and stop before implementation. For an implementation request, continue with the selected design within the authorized scope. Do not ask for approval merely because an arena was used. A prototype that edits project files requires implementation authorization; otherwise keep candidates as analysis or sketches.
