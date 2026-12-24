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

For nontrivial design work, read the [DeesseJS document policy](references/design-documents.md) before choosing the deliverable. For substantial RFCs, use the [RFC authoring system](../deessejs-mode/references/rfc-authoring.md), its [worked example](../deessejs-mode/references/rfc-worked-example.md), [technology guide practice](../deessejs-mode/references/technology-guides.md), and [technology inventory](../deessejs-mode/references/technology-inventory.md). Start applied-technology research in Nuclino and keep it draft until it passes review and is deliberately published to the product guide system. Use the independent implementation walk-through and repair loop before owner handoff. These extend this skill's document selection and investigation workflow, not a second architecture process. Use tracked construction references. Task-provided or currently accessible external context may inform a decision, but repository guidance must remain usable without it. Inspect related records only when they are provided or accessible and materially affect the decision.

When the work changes user-facing behavior, start from its product specification
in the Nuclino Product Specs collection. Link the product spec in the Technical
Design and translate its agreed requirements into implementation boundaries
and verification criteria without repeating the product proposal. If a
technical constraint would change placement, flow, scope, or observable
acceptance, flag it as an open product decision and resolve it in the product
spec before treating it as a design constraint. Use the [GitHub spec template](https://github.com/github/spec-kit/blob/main/templates/spec-template.md)
for product specs and the [GitHub plan template](https://github.com/github/spec-kit/blob/main/templates/plan-template.md)
as optional planning guidance where useful. Do not install Spec Kit. If the
Nuclino destination is unavailable or unverified, report the limitation and
provide the draft; do not guess a link. Behavior-preserving fixes and refactors
do not require a product spec.

Choose the artifact that fits the decision: no durable document for a small local change with defined behavior; a Technical Design for bounded, investigated implementation; an RFC for substantial scope, public contracts, migrations, authentication or authorization, or multi-package and consumer decisions; an ADR for one significant durable architecture decision. Use linked documents only when each adds a distinct purpose. Do not repeat a parent proposal or copy the same specification across documents. Arena candidates inform the selected document; they are not a document type.

Use the local template as the working reference. Do not require retrieval or synchronization of hosted documents. If a specific external policy or fact is necessary but unavailable, state the precise limitation rather than inventing it.

5. Report the proposed structure, key interfaces, ownership, relevant constraints, rejected alternatives when useful, and unresolved questions. Tie claims to source paths or decision records in the implementation handoff, not in RFC bodies. State the document type selected and why when a durable document is warranted. Prepare or update the selected record only when the user requests it and the destination is available. Keep proposals distinct from accepted decisions.

If the user asked for architecture or design only, stop before editing implementation. If they asked for implementation, continue within their authorized scope after the design is clear. Do not create a human approval gate unless the user requested one. This skill does not itself authorize a broader change.
