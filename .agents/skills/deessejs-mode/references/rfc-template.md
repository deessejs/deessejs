# [Specific change]

Use the [RFC authoring system](rfc-authoring.md) and its [worked example](rfc-worked-example.md). This is a starting outline, not a mandatory checklist. Keep the RFC readable as a guided argument: short explanation, concrete example, then the rule or consequence the example demonstrates. Delete irrelevant prompts. Expand a topic only where its risk or uncertainty needs evidence.

## Decision in brief

What problem is observed, who encounters it, why now, and what outcome does the recommended change enable? State the proposed direction, scope, non-goals, and consequential open owner decisions. Link related records and name which document owns each concern.

## Present behavior and evidence

Trace the current user or operator path and the constraint that motivates change. Separate verified behavior, inference, assumption, and proposal. Cite primary and version-appropriate sources for consequential facts. State what evidence proves and what remains uncertain.

## Use and contract

Show a realistic caller or journey from input through observable result. Use the same names, types, and errors throughout. Cover relevant success, validation/denial, timeout or provider failure, retries, and recovery. State authorization, defaults, side effects, compatibility, and which details are proposed. If future reuse is claimed, show at least two concrete consumers and the common need that justifies the shared boundary.

For every affected surface, provide a typed API and practical example at appropriate depth. RFC examples and implementation plans must pass the no-internal-service-layer rejection gate in the [authoring system](rfc-authoring.md): use focused functional modules, pure functions where useful, and explicit typed dependencies; reject service classes/interfaces/objects, service locators, service-object layers, and disguised `Manager` equivalents. Core may still own domain use cases and orchestration through focused modules and functions. Do not confuse the application architecture rule with vendor or infrastructure product terminology or existing infrastructure client names. Prefer small named data-first definitions/helpers where they make consumption clear, extract reusable domain types only for evidenced shared meaning, and show Drizzle schemas in TypeScript. Keep prose concise, group version facts, and split lengthy code into explanatory pieces.

## Design and rationale

Explain ownership and the boundaries the request crosses. State invariants and, where behavior is stateful, allowed states and deterministic transitions. Cover data shape, concurrency, trust, migration, rollout, rollback, and operations only as they apply. Walk one example into the architecture, then show enough TypeScript or a bounded prototype to demonstrate that the contract has a credible implementation path. Label uncompiled examples. Do not change production as a reference implementation.

Compare the recommended direction with credible alternatives, including keeping current behavior or using an existing native primitive where appropriate. The RFC authoring system requires a comparison of at least three meaningful independent practitioner or implementation candidates where available, or a documented search scope and evidence gap. Distinguish first-party operating evidence from vendor capability documentation, then explain which patterns this repository should adopt, adapt, or reject and why. Package docs alone do not satisfy the research/readiness gate. Explain rejected choices and material tradeoffs. Link relevant prior proposals, dependencies, superseded decisions, and technology guides. Do not repeat their content.

## Acceptance and implementation handoff

State observable pass/fail scenarios and how each will be verified, including material test setup, fixtures, isolation, cleanup, and CI path. Keep future plan distinct from evidence already obtained. Link implementation issues/plans rather than turning the RFC into a task dump. State explicit owner approval needed before implementation; acceptance criteria do not imply that work has been shipped.

## Open decisions and history

List only unresolved questions that depend on the product/architecture owner. For each, provide evidence, recommendation, credible option, consequence, affected scope, owner, and blocking stage. Agent-owned engineering gaps stay with the champion for repair and independent re-review.

Maintain destination-native status and history. Link amendments, replacements, and superseding decisions; distinguish accepted direction from current implementation and post-implementation evidence. Remove this instruction before acceptance.

## References

List primary public sources and what each establishes, labeling whether a source reports practitioner operation, describes an implementation, or documents vendor capability. Link related internal records using the destination's native references. Keep private repository provenance and delivery evidence in the authorized implementation record when the destination's policy requires it.
