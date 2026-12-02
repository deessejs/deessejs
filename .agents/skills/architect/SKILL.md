---
name: architect
description: Shape nontrivial DeesseJS work before coding by grounding the design in current behavior and rationale, then defining ownership, contracts, and module boundaries. Use when an interface or cross-workspace structure needs a decision. Skip for a clear local change.
---

# Architect

Establish a maintainable design before implementation commits to an interface or module boundary. Keep the work proportional to the uncertainty and blast radius.

1. Restate the requested outcome and identify affected workspaces, users, and constraints. Read root `AGENTS.md`, `WORKSPACES.md`, and the owning workspace guides.
2. Use the [how](../how/SKILL.md) workflow to trace current behavior, callers, contracts, and ownership. Use [why](../why/SKILL.md) when past decisions or tradeoffs matter. Reuse those findings instead of repeating their searches.
3. Describe the data or state shape first. Identify its source of truth, who owns it, how it crosses boundaries, and which invariants callers rely on. For each boundary, name the responsibility and the smallest useful interface.
4. For a straightforward change with one clear shape, present that design directly. For a genuinely uncertain choice between structurally different approaches, route to [arena](../arena/SKILL.md) instead of multiplying speculative sketches.
5. Report the proposed structure, key interfaces, ownership, relevant constraints, rejected alternatives when useful, and unresolved questions. Tie claims to source paths or decision records.

If the user asked for architecture or design only, stop before editing implementation. If they asked for implementation, continue within their authorized scope after the design is clear. Do not create a human approval gate unless the user requested one. This skill does not itself authorize a broader change.
