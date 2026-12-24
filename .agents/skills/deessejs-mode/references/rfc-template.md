# RFC: [specific change]

Use this eleven-section map as the normal output for a substantial RFC. The [authoring system](rfc-authoring.md) defines the lifecycle and quality gates. Its five reasoning passes are not document headings. Keep the RFC readable as a guided argument: concise explanation, concrete example, then the contract or consequence that example proves. Expand to the depth of risk and evidence; delete irrelevant prompts and briefly explain when a material concern does not apply. Put product behavior and consumer examples before internal architecture.

## 1. Summary and proposed decision

State the problem, recommended change, and resulting behavior. Include a short before/after example where useful. Separate verified facts, requirements, assumptions and proposals. Name the decision owner, scope, non-goals and linked records that own adjacent concerns.

## 2. Problem, evidence, and current behavior

Who encounters the problem, under what conditions, and with what consequence? Describe the current user/operator and system path before proposing a fix. Trace source claims to repository behavior, installed versions, primary external references and practitioner evidence. State what each item proves and what remains uncertain. Do not use repository paths as evidence citations in the RFC body. A code example may name an existing or proposed file solely to clarify placement; label it accordingly and do not imply that the path is a public source citation.

| Evidence | Observed behavior or fact | Relevance and uncertainty |
| --- | --- | --- |
| [source, observation, or measurement] | [what it establishes] | [decision it informs and limits] |

## 3. Goals, scope, and non-goals

- Required in this increment:
- Explicitly out of scope:
- Deferred work:
- Assumptions to validate:
- Dependencies or branch/release prerequisites:

## 4. User or operator journey and examples

Show the current constraint, proposed normal path, and meaningful loading, empty, denied, validation, dependency failure/retry and recovery states. State what users/operators observe and which choices are product-facing. For developer-facing changes, show a practical caller before describing internal components. For each material Web/API/CLI/MCP surface, demonstrate success, invalid or denied access, failure/retry, and existing-consumer or migration behavior before the architecture section.

## 5. Detailed design

Start from the user-visible contract and work inward. Explain component ownership and the path through actual repository boundaries. Mark proposed APIs, files and exports as proposed.

### Affected components and responsibilities

| Component or surface | Current responsibility | Proposed change |
| --- | --- | --- |
| [component] | [verified current behavior] | [specific change] |

### Data and invariants

Include exact data shape, constraints, ownership, authorization, concurrency, migration, rollout, rollback, and recovery where applicable. Name which guarantees are enforced by the database, trusted server logic, or runtime validation.

### Contracts and consumers

For each changed API, SDK, CLI, MCP tool, or serialized format, define ownership, typed input, defaults, success output, errors, authorization, side effects, compatibility, and a complete example.

Treat every affected web, backend, CLI, MCP or other surface as a first-class contract. Do not use a shallow mention in place of its call shape, lifecycle, errors, security and compatibility. Availability and discovery never grant authorization: enforce access at each protected operation. Use small named data-first definitions where they clarify consumption. Use focused functional modules, pure functions where suitable and explicit typed dependencies. Do not design an internal service layer or hide effects behind service-shaped objects. Extract shared domain types only where consumers share an evidenced meaning.

Show invariants, data shapes, trust/order boundaries and state transitions. Meaningful state must be explicit and transitions deterministic. Database examples use the repository’s TypeScript Drizzle form; explain constraints, transaction boundaries, migration ownership and generated SQL separately. Trace provider and framework integrations to their pinned versions and actual capabilities. Keep version facts grouped in a compact list/table and code in small related pieces. Explain what each example demonstrates and verify that examples agree across consumers. A reference implementation is design evidence only, not permission to change production.

Label each substantial TypeScript block as consumer example, declaration contract, implementation, or partial excerpt. Give its existing/proposed file path when relevant and include the actual imports needed to understand it; mark proposed imports distinctly. Keep normative API shape separate from usage and implementation. A declaration-only `.d.ts` contract may use `export declare function` and `Promise<T>` for asynchronous results. Do not call an incomplete signature an implementation. Prefer named input/result/row types when they improve comprehension, break large examples into small blocks with blank lines, define unfamiliar terms before code, and do not invent custom helpers/errors to settle an open product decision.

### Failure and recovery

Describe relevant validation failures, denied access, timeouts, retries, idempotency, partial failure, and user/operator recovery.

## 6. Compatibility, migration, and adoption

Explain what remains compatible and what changes. Cover existing clients and data, migration/backfill, rollout order, release/version needs, rollback, and irreversible boundaries when applicable.

## 7. Alternatives, drawbacks, and prior art

| Option | Benefits | Costs or limitations | Decision and reason |
| --- | --- | --- | --- |
| Keep current behavior | | | |
| Recommended proposal | | | |
| Credible alternative | | | |

Compare keeping current behavior, the recommendation and credible alternatives. The mandatory practitioner gate requires at least three meaningful independent candidates where available, or a bounded search and evidence gap. Distinguish practitioner operation, implementation evidence and vendor capability documentation. Explain what to adopt, adapt or reject for DeesseJS and why. Package docs alone do not pass the gate. Compare material operational, security, privacy, reliability and performance effects, and link prior decisions and technology guides without copying them.

## 8. Validation, operations, and acceptance

Define observable pass/fail results for important user journeys and invariants. Explain the real validation plan, fixtures, isolation, cleanup, configuration and CI path. State separately which checks are planned and which were actually run, with exact evidence. Include operational signals, named owner, SLO/workload and recovery measurement when relevant. Separate current measurements, hypotheses and evidence still needed. Do not claim capacity or production readiness without evidence. Process adoption alone does not establish improved quality or less rework; make those claims only after sampled outcome evidence.

| Scenario | Expected observable result | Verification evidence or plan |
| --- | --- | --- |
| Normal flow | | |
| Invalid or denied request | | |
| Dependency failure and recovery | | |
| Existing consumer compatibility | | |

## 9. Implementation and delivery plan

Link a small ordered plan or issues, assign implementation/review responsibilities, and note prerequisites and verification. Keep this plan distinct from design authority. No implementation begins without explicit owner approval of scope.

## 10. Open questions and decisions

List only genuine unresolved product or consequential architecture choices. Agent-owned engineering gaps stay with the champion for repair. For each owner decision, give evidence, recommendation, credible alternative, consequence, owner and blocking stage.

| Question | Evidence and recommendation | Consequence and blocking stage | Decision owner |
| --- | --- | --- | --- |
| | | | |

If none remain, say so. Keep status and history in the destination’s native fields; link amendments and superseding decisions instead of silently rewriting accepted history.

## 11. References and delivery evidence

List public sources and what each establishes, with versions and access dates where facts can drift. Label practitioner operation, implementation, vendor capability and repository observation distinctly. Link related internal records using destination-native links. Record the exact RFC revision used for independent review. If the destination document is updated, preserve its version history and comment IDs/metadata, then read the persisted revision back to verify body integrity and formatting. Keep actual implementation, test, release and delivery evidence in the authorized delivery record, not as claims about planned work. Remove unused prompts before presenting a complete RFC.
