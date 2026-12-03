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

## Design document

For nontrivial design work, read the [DeesseJS document policy](references/design-documents.md) before choosing the deliverable. When Nuclino is accessible, read the live RFC, Technical Designs, or ADR collection guidance as relevant and inspect existing documents for the same feature or decision. After choosing a document, read its linked local template as a construction aid. This removes the need to search for a template first but does not replace checking live policy.

Choose the artifact that fits the decision: no durable document for a small local change with defined behavior; a Technical Design for bounded, investigated implementation; an RFC for substantial scope, public contracts, migrations, authentication or authorization, or multi-package and consumer decisions; an ADR for one significant durable architecture decision. Use linked documents only when each adds a distinct purpose. Do not repeat a parent proposal or copy the same specification across documents. Arena candidates inform the selected document; they are not a document type.

Use the local template as a construction aid, while treating Nuclino's collection and template as the working reference. If a live template materially differs, report the conflict and follow the live policy. If Nuclino is unavailable, state that the local copy's freshness could not be checked. Do not imply an automated sync check exists.

5. Report the proposed structure, key interfaces, ownership, relevant constraints, rejected alternatives when useful, and unresolved questions. Tie claims to source paths or decision records. State the document type selected and why when a durable document is warranted. Prepare or update the selected Nuclino record when the task calls for that durable artifact. Keep proposals distinct from accepted decisions. If Nuclino is unavailable, return a complete draft in the requested medium and state that limitation.

If the user asked for architecture or design only, stop before editing implementation. If they asked for implementation, continue within their authorized scope after the design is clear. Do not create a human approval gate unless the user requested one. This skill does not itself authorize a broader change.
