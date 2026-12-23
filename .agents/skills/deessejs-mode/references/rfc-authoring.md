# RFC authoring system

This is the tracked working reference for preparing, reviewing, and maintaining product or architecture RFCs. The adjacent [worked example](rfc-worked-example.md) shows how a connected proposal reasons from one TypeScript consumer path into contracts and architecture. The [source comparison](rfc-source-comparison.md) records primary PEP, Rust RFC, and practitioner evidence behind these practices. The [technology guide practice](technology-guides.md) explains how to preserve applied knowledge about external technologies. These references work without a hosted knowledge service. A hosted system may be the document destination, not a prerequisite for authoring.

## Choose the artifact and define authority

Use an RFC when scope, behavior, or architecture is substantial: multiple consumers or packages, public contracts, migrations, trust boundaries, or consequential future capability. A small bug or scoped change belongs in an issue and PR when expected behavior is already clear. A Product Spec is optional and useful when customers need to agree on visible placement, journeys, or outcomes. The RFC remains necessary when its architectural criteria apply; link the two and make the Product Spec authoritative for customer-visible behavior. A Technical Design may later own a bounded implementation increment. An ADR records one accepted decision with lasting consequences. An implementation plan or issue tracks execution, not design authority.

Before drafting, locate related RFCs, ADRs, specs, implementation records, and technology guides. Establish one authoritative record per concern. Link dependencies, prerequisites, superseded or amended decisions, and downstream records in both directions where possible. Record status and history using destination-native fields or version history. When a later proposal changes an accepted decision, link the superseding record and explain what remains valid. Never edit an old decision silently or duplicate its whole design.

## Purpose and decision quality

Make the proposed outcome concrete enough for a decision owner to accept or reject and for an implementer to understand without conversation history. Begin with the problem, affected user or operator, situation, consequence, verified current behavior, recommended default, observable outcome, scope, and non-goals.

The champion owns the lifecycle: discovery, source-backed research, draft synthesis, linked-record maintenance, specialist coordination, asynchronous progress, and repair. Keep a sizeable RFC in draft while learning. The decision owner should not have to supply missing engineering analysis. Reserve owner attention for consequential product or architecture tradeoffs that genuinely depend on their authority. Do not begin implementation until the owner explicitly approves the scope for implementation.

Before stating a preferred design, complete the practitioner comparison below. A provisional hypothesis may guide the search, but do not present it as the recommendation until actual engineering practice and implementation evidence have been compared. Then use five reasoning passes, revisiting a pass when evidence changes:

1. **Problem and product boundary:** who needs what, present evidence, outcomes, scope, exclusions, constraints, and which user-visible choices need owner authority.
2. **Consumption and contract:** walk real consumers and show how each invokes the capability, what it observes, and how existing callers coexist. Start from present use cases, then identify the smallest shared concept that serves them; do not invent a generic API without multiple evidenced consumers. If consumers have distinct schemas or interfaces, compare their invariants and policy first. Shared projections can motivate a common capability, but do not prove one: preserve meaningful differences and state why the proposed boundary fits each caller.
3. **Architecture and semantics:** name owners, boundaries, data/state transitions, invariants, trust, side effects, concurrency, failures, retries, recovery, and lifecycle. Make transitions deterministic. Represent meaningful states explicitly with a discriminated union or equivalent; do not let an undocumented combination of booleans or flags encode the state machine.
4. **Implementation technique:** establish a plausible reference path through actual project primitives and pinned libraries. Compare a native capability, maintained library, and bespoke option where they are plausible; prefer the proven integrated primitive unless a requirement shows why it does not fit. A happy-path snippet that only proves “it works” is not enough for substantial architecture. Show the real boundary, failures, state and concurrency behavior, and operations. Use a small prototype only when it answers a design uncertainty. The example is evidence that the contract can be realized, not authorization to modify production.
5. **Compatibility, alternatives, and independent challenge:** analyze existing consumers/data, versioning, migration, rollout, rollback, credible alternatives, prior proposals, dependencies, and a reviewer walk-through from text to representative implementation.

The passes are questions to reason through, not five mandatory document sections. Depth follows risk and uncertainty: expand where a wrong choice changes a contract, data, trust boundary, operational recovery, or consumer behavior; summarize where evidence is simple and stable. Alternate short explanation with small, coherent examples. Explain why an example demonstrates the decision and what it leaves out. Avoid long tables that replace reasoning.

Research the current implementation and relevant contracts. Separate fact, inference, assumption, proposal, and verified outcome. Do not invent routes, tables, command names, authorization rules, product commitments, measurements, or APIs to fill gaps. Mark genuine product decisions for their decision owner, with a recommendation and consequence. Resolve routine technical design before asking for product approval.

### Required practitioner comparison

For every substantial RFC, architecture proposal, or engineering workflow, research how credible comparable teams actually solve and operate the underlying problem before recommending a design. This is a mandatory evidence and readiness gate, not optional prior-art reading. Package documentation can establish available APIs and constraints, but an RFC supported only by package/SDK docs has not passed this gate.

Search for at least three meaningfully independent candidates where available. Candidates can be first-party engineering accounts, published internal operating processes, production architecture reports, or open-source implementations whose code, tests, release history, or operations evidence can be inspected. A vendor’s product documentation may explain its architecture; it does not by itself prove independent adoption or successful operation. Do not count several pages from one organization as independent candidates, and do not pad the comparison with generic articles that do not illuminate the decision. If the bounded search finds fewer than three qualifying candidates, record what sources and candidate classes were searched, which candidates qualified, the specific evidence gap, and how it limits confidence. Keep researching an agent-owned gap when it materially blocks a recommendation; do not pass it to the owner as a product decision.

For each useful candidate, distinguish reported practice from stated design or marketing. Extract the concrete mechanism and lifecycle that matter to the proposal: who owns it, where it runs, how it is deployed and configured, how operators validate and observe it, what happens on stale data or dependency failure, how it is rolled back, and when or how it is retired. Not every topic applies; follow the actual proposal’s risks. Compare these mechanisms and tradeoffs with the repository’s pinned stack, current boundaries, users, and constraints. State which pattern to adopt, adapt, or reject and why. Do not transfer a peer team’s scale, infrastructure, or complexity to DeesseJS without evidence that the underlying need and operating conditions match.

The source comparison records a worked feature-availability example. It separates GitLab and Spotify’s first-party practitioner evidence from LaunchDarkly and Unleash’s vendor architecture documentation. The RFC should use comparable evidence for its own problem, not copy that example into every proposal.

## Scope and design detail

Assess only affected or materially relevant surfaces. Describe user or operator outcomes, not only implementation tasks. Show complete, contextual examples for proposed interfaces, including ownership, inputs, defaults, outputs, errors, authorization, side effects, compatibility, and recovery where applicable. Mark new modules, routes, exports, and contracts as proposed. Do not imply an example compiles or a proposal is approved or shipped before that is verified.

For persistence, specify types, nullability, defaults, keys, constraints, indexes, deletion behavior, tenant boundaries, migration/backfill, rollout, verification, rollback, and recovery as applicable. Include a schema example when it materially communicates the design. For API-to-domain-to-database work, make ownership and the contract at each affected boundary clear. For UI changes, show the proposed navigation or route structure and meaningful loading, empty, denied, validation, failure, and recovery states. Include CLI, MCP, operations, email, or other surfaces only when in scope or needed to explain a credible deferral.

### DeesseJS architecture rejection gate

An RFC or implementation plan must not introduce an internal application service layer: reject service classes, service interfaces or service-shaped application objects, service locators, and domain behavior organized behind a service-object layer, including cosmetic renames such as `*Manager`. This does not forbid Core from owning domain use cases and orchestration as documented in its workspace guide; express those as focused domain modules and functions, not as service objects or a new service layer. Use pure functions when suitable, pass infrastructure and effects through explicit typed dependencies, and return typed data. Keep transport composition in `packages/api`, domain rules and use cases in focused `packages/core` modules, persistence and Drizzle access in `packages/database`, and provider adapters at their existing package boundaries. Follow actual workspace ownership guides for details.

This prohibition concerns application architecture. It does not ban vendor or infrastructure product terminology, provider SDK concepts, protocol services, or existing infrastructure client terminology such as `CacheService` in `@workspace/cache`; it also does not authorize an RFC to expand or duplicate those abstractions. Explain the boundary and ownership instead of renaming existing repository concepts. Ground accepted examples in actual functions such as `canAccessOrganizationBilling(role, action)` or `createApiRateLimiter(dependencies)` in focused modules. A rejected shape is `new OrganizationService(locator).canAccess(...)`, or a `CacheManager` wrapper that hides the same service-locator and domain-service design.

Apply this gate to prose, diagrams, every TypeScript example, proposed package exports, and linked implementation plans. The independent walk-through must flag a service layer or disguised equivalent as a blocking agent-owned finding. Do not mark the RFC ready until the design is repaired into repository-aligned functional modules and the revised path is independently re-reviewed.

Make every affected consumer surface first-class. If web, backend, CLI, MCP, or another client is in scope, give each its own typed contract and practical call example, then explain shared semantics and meaningful differences. Do not satisfy this with a shallow “also supports CLI/MCP” aside. For data-first APIs, introduce small named typed definitions or helpers when they make a repeated shape legible; demonstrate ordinary consumption instead of forcing readers to decode a large object-literal schema. Extract reusable domain types, such as a genuinely shared `Environment` alongside `Availability`, only when current or evidenced consumers share that meaning.

Use the repository’s TypeScript Drizzle schema form for database design examples, not standalone SQL as the primary schema illustration. Keep paragraphs concise, group version facts into a compact list or table, and split long code into short blocks near the explanation that gives each block meaning. These are readability and contract checks, not a demand to add abstractions or sections where they do not help.

Choose one recommended direction and explain meaningful alternatives, tradeoffs, operational costs, and relevant security, privacy, reliability, and performance effects. Keep scope proportional. Use a single authoritative RFC for a decision; linked design records should add distinct implementation detail rather than duplicate the proposal.

For substantial interfaces, include a complete illustrative TypeScript thread using one vocabulary from caller through boundary to result/error. Include a normal path, an invalid or denied path, and a relevant failure/recovery path. Show how at least two concrete consumers use the same abstraction when claiming future reuse. Label names and signatures illustrative or proposed, and say whether code was compiled. Avoid examples that switch names, omit required context, or imply production behavior. For protocols and asynchronous work, specify ordering, idempotency, timeout, cancellation, retry, and partial completion where they matter. For stateful capability, enumerate states and allowed transitions and identify the authority that performs each transition.

An RFC's reference implementation is design evidence: enough code or a bounded prototype to expose feasibility and semantics. It must not be a production implementation before the decision owner authorizes scope. Link the eventual implementation plan/issues rather than copying task lists into an RFC. After implementation, reconcile the record with actual behavior, preserve useful history, and link shipped evidence without rewriting proposal history as if it were always true.

## Research and references

Support consequential or version-sensitive claims with appropriate evidence, such as current source, installed dependency versions, official documentation, reproducible observations, or measured data. State what each source supports and expose uncertainty. Confirm actual implementation state and merged dependencies; a merged change does not by itself establish production availability. Do not cite planned tests as executed evidence.

Keep repository provenance out of the RFC body: no repository paths, filenames, source links, PR links, or pinned commits. Internal source inspection may support a clearly labeled current-behavior statement without being cited in the RFC. External references should be public sources relevant to the proposal. Use native links only for related records in the chosen document system, when available and authorized; otherwise give enough context to proceed without them.

## Review, approval, and delivery

Keep research, drafting, discussion, approval, implementation authorization, and acceptance distinct. Discussion does not equal approval. Design acceptance does not prove implementation, migration, deployment, or production availability. Follow the task's stated decision owner and approval route. If that context is missing and blocks a decision, state the gap; do not invent a status or approver.

Define observable acceptance criteria and an appropriate verification plan. State fixtures, isolated data, cleanup, configuration, CI path, and what is mocked when material. Keep actual test, review, release, and delivery evidence in the implementation handoff or delivery tracker, not as future-tense claims in the RFC. Update the decision record only when authorized and distinguish delivered behavior from the proposal.

### Readiness and repair loop

The champion prepares a coherent candidate and asks an independent reviewer to follow one representative implementation path using only the RFC and linked references. The reviewer is not asked whether the prose is good in general. They must attempt to determine, concretely:

- what caller invokes which owned interface with what exact input and default;
- what success, error, authorization, side effect, and state change the caller observes;
- what happens on invalid input, timeout, retry, concurrency, partial failure, and recovery where relevant;
- whether a semantic already present in prose or a linked record is projected consistently into the typed caller contract, internal result, transitions, error mapping, and acceptance scenario, without introducing duplicates;
- which existing consumer and data remain compatible, and what dependency or migration order applies;
- whether a proposed bespoke mechanism replaces an existing native or maintained capability, and what concrete requirement, measured evidence, and maintenance owner justify that choice;
- whether capacity claims distinguish workload shape, stated SLO, measured current proof, scalable boundaries, bottleneck hypotheses, and evidence still needed;
- which observable acceptance result proves the requirement and how it can be verified;
- which claims lack source evidence or rest on assumptions.
- whether at least three meaningful independent practitioner/implementation candidates were compared, or a bounded search and evidence gap were recorded; whether first-party practice was distinguished from vendor capability documentation; and whether the recommendation explicitly adopts, adapts, or rejects the relevant patterns for this repository. An RFC that only cites package docs fails readiness.
- whether all examples, diagrams, exports, and implementation plans avoid an internal service layer and disguised manager/service-locator equivalents, while preserving precise scope around external provider/infrastructure terminology and existing client names;
- whether every affected consumer surface has a typed contract, realistic usage, lifecycle, errors, security and compatibility treatment at appropriate depth, and whether data-first shapes, reusable domain types, and Drizzle TypeScript examples are clear rather than schematic;
- whether the RFC uses concise readable paragraphs, grouped version facts, and code blocks small enough to review in context.

The reviewer returns findings with location, scenario, consequence, and evidence. Challenge a substantial proposal that stops at a happy path, recreates an available native or maintained mechanism without a demonstrated need, or claims a scale target without workload and measurement evidence. These are agent-owned analysis gaps, not automatically owner tradeoffs. Before marking a requirement missing, trace it through prose, examples, diagrams, and linked records. Classify whether the underlying semantic is absent, or present but not projected consistently into the public/internal contract, explicit states, examples, or verification criteria. The second kind is still an agent-owned repair, but preserve the sound existing decision and make its implementation consequences legible instead of asking the owner to decide it again or duplicating the design. When several consumers expose similar projections, test whether the policy is actually shared and name the differences.

The champion classifies each finding as **agent-owned** (missing analysis, contradictory examples, unspecified mechanics, weak evidence, absent verification path, or a gap between agreed prose and usable contract) or **owner-dependent** (a real product choice or consequential tradeoff that only the owner can settle). The champion repairs every agent-owned finding, updates linked artifacts, and obtains independent re-review of the revised draft. Findings may be closed only with the changed passage/evidence or a reasoned rejection. No “ready” label while a blocking finding remains.

The owner packet contains only unresolved owner-dependent decisions, each with the question, evidence, recommendation, credible option, consequence, and affected scope. Preserve unresolved decisions in the RFC with owner and blocking status. Readiness is demonstrated by the implementation walk-through and closed agent-owned findings, not by elapsed time, template completion, or the absence of comments. For learning, record categories and later implementation surprises; use those observations to improve the process and avoid making the owner repeat the same review.

### Entry and exit conditions

| Stage | Entry | Exit |
| --- | --- | --- |
| Research | RFC threshold met; champion and affected boundary identified | Current behavior, primary sources, linked records, dependencies, uncertainties, and the scoped practitioner search are traceable; qualifying practice/implementation evidence is compared or the candidate gap and its effect on confidence are explicit |
| Design draft | Problem and scope have evidence; practitioner comparison is recorded before the preferred design | One recommended design has coherent caller examples, boundaries, semantics, failure paths, alternatives, and acceptance criteria at risk-appropriate depth, with concrete reasons for adopting, adapting, or rejecting peer patterns; all examples and plans pass the DeesseJS architecture rejection gate |
| Independent walk-through | Candidate is coherent enough to follow | Concrete findings are recorded and classified; all agent-owned blockers are repaired and independently re-reviewed |
| Owner decision | Only genuine owner-dependent choices remain | Each is decided, explicitly deferred with scope consequence, or left open and visibly blocking the affected decision |
| Implementation handoff | Explicit scope approval exists | Linked issues/plan assign implementation and verification; no RFC prose is treated as proof of delivery |
| Reconciliation | Implementation evidence exists | Record distinguishes intended from delivered behavior and links actual acceptance/release evidence; supersession/amendment links are current |

An owner may choose to review earlier for a specific high-impact tradeoff, but the champion still owns completion of the engineering analysis. This does not imply a fixed schedule or broad approval gate for unrelated work.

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

Use the [worked example](rfc-worked-example.md) as a reasoning demonstration, not a required product API. Use the [source comparison](rfc-source-comparison.md) to apply the practitioner-evidence rule and distinguish operating evidence from vendor architecture claims. Use the [technology guide practice](technology-guides.md) to link selectively to versioned, maintained applied guidance instead of copying external documentation into each RFC.
