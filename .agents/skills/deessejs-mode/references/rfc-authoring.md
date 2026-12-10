# RFC authoring guide

This guide is the tracked working reference for preparing and reviewing product or architecture RFCs. It must remain usable without any hosted knowledge service. RFCs may be written in a hosted document system when requested, but that system is a destination, not a dependency for authoring guidance.

## Purpose and decision quality

Make the proposed outcome concrete enough for a decision owner to accept or reject and for an implementer to understand without conversation history. Begin with the problem, affected user or operator, situation, consequence, verified current behavior, recommended default, observable outcome, scope, and non-goals.

Research the current implementation and relevant contracts. Separate fact, inference, assumption, proposal, and verified outcome. Do not invent routes, tables, command names, authorization rules, product commitments, measurements, or APIs to fill gaps. Mark genuine product decisions for their decision owner, with a recommendation and consequence. Resolve routine technical design before asking for product approval.

## Scope and design detail

Assess only affected or materially relevant surfaces. Describe user or operator outcomes, not only implementation tasks. Show complete, contextual examples for proposed interfaces, including ownership, inputs, defaults, outputs, errors, authorization, side effects, compatibility, and recovery where applicable. Mark new modules, routes, exports, and contracts as proposed. Do not imply an example compiles or a proposal is approved or shipped before that is verified.

For persistence, specify types, nullability, defaults, keys, constraints, indexes, deletion behavior, tenant boundaries, migration/backfill, rollout, verification, rollback, and recovery as applicable. Include a schema example when it materially communicates the design. For API-to-domain-to-database work, make ownership and the contract at each affected boundary clear. For UI changes, show the proposed navigation or route structure and meaningful loading, empty, denied, validation, failure, and recovery states. Include CLI, MCP, operations, email, or other surfaces only when in scope or needed to explain a credible deferral.

Choose one recommended direction and explain meaningful alternatives, tradeoffs, operational costs, and relevant security, privacy, reliability, and performance effects. Keep scope proportional. Use a single authoritative RFC for a decision; linked design records should add distinct implementation detail rather than duplicate the proposal.

## Research and references

Support consequential or version-sensitive claims with appropriate evidence, such as current source, installed dependency versions, official documentation, reproducible observations, or measured data. State what each source supports and expose uncertainty. Confirm actual implementation state and merged dependencies; a merged change does not by itself establish production availability. Do not cite planned tests as executed evidence.

Keep repository provenance out of the RFC body: no repository paths, filenames, source links, PR links, or pinned commits. Internal source inspection may support a clearly labeled current-behavior statement without being cited in the RFC. External references should be public sources relevant to the proposal. Use native links only for related records in the chosen document system, when available and authorized; otherwise give enough context to proceed without them.

## Review, approval, and delivery

Keep research, drafting, discussion, approval, implementation authorization, and acceptance distinct. Discussion does not equal approval. Design acceptance does not prove implementation, migration, deployment, or production availability. Follow the task's stated decision owner and approval route. If that context is missing and blocks a decision, state the gap; do not invent a status or approver.

Define observable acceptance criteria and an appropriate verification plan. State fixtures, isolated data, cleanup, configuration, CI path, and what is mocked when material. Keep actual test, review, release, and delivery evidence in the implementation handoff or delivery tracker, not as future-tense claims in the RFC. Update the decision record only when authorized and distinguish delivered behavior from the proposal.

## Labels and editing

Use nearby plain labels where ambiguity is possible:

- **Current behavior:** verified implementation or live-product fact.
- **Proposed default:** complete recommended direction, not yet accepted or shipped.
- **Inference:** conclusion drawn from stated evidence.
- **Assumption:** premise that still needs validation.
- **Alternative:** credible option with its tradeoff and selection rationale.
- **To decide:** genuine product or business choice, including owner, recommendation, and consequence.
- **Illustrative:** teaching fragment that is not a proposed interface or contract.

Write in English. Use the destination's title field when available instead of duplicating a heading or metadata block. Remove all prompts, placeholders, and unfinished sections before presenting a complete RFC. Keep only applicable sections; explain briefly when a material expected concern does not apply. Do not hide missing design behind a TODO, a vague sketch, or an illustrative label.
