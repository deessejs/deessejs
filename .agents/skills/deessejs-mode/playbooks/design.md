# Design and implementation

Choose the smallest useful design workflow for the user's request. This playbook connects architecture, option comparison, parallel work, and adversarial review. These are complementary tools, not a mandatory sequence. Do not run every skill on every task.

## Route by need

- For user-facing work, use [product-design](../../product-design/SKILL.md) as the design and implementation entry point. When implementation changes a rendered interface, also use [visual-review](../../visual-review/SKILL.md) for screenshot evidence and the independent visual review stop/go. CI and functional checks do not replace that review. Design-only and documentation-only requests do not need fabricated UI evidence.
- Use [architect](../../architect/SKILL.md) when a nontrivial task has interface, state ownership, package, or module-boundary decisions. Ground it in [how](../../how/SKILL.md) and [why](../../why/SKILL.md) evidence when those sources affect the design. Skip it for a clear local change.
- Use [arena](../../arena/SKILL.md) only when materially different structures remain plausible and choosing the wrong one would be costly. It compares designs against task-specific criteria. It does not run competing implementations.
- Use [swarm](../../swarm/SKILL.md) when research or implementation can be divided into independent slices and current session tools support safe coordination. A worker-free sequential path is required when they do not.
- Use [interrogate](../../interrogate/SKILL.md) when the user asks for an adversarial review or when a concrete design or diff has enough risk that a challenge materially helps. It returns evidence and never applies findings.

A common path for a cross-workspace feature is `architect`, then implementation, then `interrogate` when review was requested or risk warrants it. Add `arena` only for an unresolved structural choice. Add `swarm` only for independent slices. A small bug fix may need none of these skills.

When a plausible skill is skipped because its cost would not add useful signal, explain that choice when it changes the expected work or outcome. Do not narrate routine skips.

## DeesseJS design documents

For nontrivial design work, read the [Architect document policy](../../architect/references/design-documents.md). Inspect relevant live Nuclino collection guidance and existing RFCs, Technical Designs, and ADRs when accessible. After choosing a document, read its linked local template as a construction aid so the agent does not need to discover it first; Nuclino remains the working reference. If the live template materially differs, surface the conflict and follow the live policy. Do not claim a synchronization check exists.

Choose no durable document for a small local change with defined behavior, a Technical Design for bounded and investigated implementation, an RFC for the substantial scope and contract decisions named in the reference, or an ADR for one lasting architectural decision. Link documents only when each covers a distinct purpose. Do not repeat a parent proposal or copy the same specification. Arena candidates feed the selected document and are not a document type.

## Preserve the request boundary

1. Identify whether the user asked for investigation, design only, or implementation. For understanding-only questions, use the read-only [Investigation playbook](investigation.md).
2. For architecture or design only, return the recommended structure, relevant interfaces, tradeoffs, evidence, and uncertainty. Prepare the selected durable Nuclino document when one is warranted. Stop before editing implementation.
3. For implementation requests, do the design work needed to make the implementation sound, then proceed within the scope already authorized by the user. Do not add a human approval gate just because a design workflow ran.
4. If an implementation request has a material ambiguity that changes the behavior or boundary, state a bounded assumption and proceed with independent work. Ask only when the missing decision cannot be reasonably inferred and would make the result misleading or unsafe.
5. Keep evidence, tool limits, and worker independence truthful. Follow repository instructions for source access, changesets, verification, and delivery.

This playbook adapts the [PStack architect](https://github.com/cursor/plugins/blob/main/pstack/skills/architect/SKILL.md), [arena](https://github.com/cursor/plugins/blob/main/pstack/skills/arena/SKILL.md), [swarm](https://github.com/cursor/plugins/blob/main/pstack/skills/swarm/SKILL.md), [interrogate](https://github.com/cursor/plugins/blob/main/pstack/skills/interrogate/SKILL.md), and [mode routing](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/SKILL.md) patterns to Codex and this repository. Use only capabilities exposed in the active session. There is no dependency here on Cursor-specific model configuration, slash commands, TODO tools, or transcript paths.
