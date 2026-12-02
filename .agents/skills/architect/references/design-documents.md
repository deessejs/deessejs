# DeesseJS design documents

## Source and drift

This file is a synchronized agent reference for construction, not a replacement for Nuclino. Nuclino collections and their `_TEMPLATE` items remain the working references. This copy is maintained manually and has no automated sync check.

Use the local template below without searching Nuclino just to find its template. When Nuclino is accessible, read the live collection guidance and inspect relevant existing documents before selecting or drafting a document. If a live template materially differs from this copy, state the conflict and follow the live collection and template. If Nuclino is inaccessible, the local copy can guide a draft; say that its freshness could not be checked. Do not imply this repository copy is canonical.

- RFCs: [collection](https://app.nuclino.com/t/b/079dc4f3-635a-4515-b3f6-65e2a2c1821b?n), [working template](https://app.nuclino.com/t/b/36f5d6c0-a5ae-4762-849d-b7d9f1433040?n)
- Technical Designs: [collection](https://app.nuclino.com/t/b/1db6c374-d48b-487c-a1ff-7aeea2853181?n), [working template](https://app.nuclino.com/t/b/e7355c1f-c370-48e5-a1fe-923d7a25633e?n)
- ADRs: [collection](https://app.nuclino.com/t/b/40508bfc-7d27-4a20-845e-d132ceb77312?n), [working template](https://app.nuclino.com/t/b/02c12f33-50f4-4688-9864-bc8bc3c0cfc3?n)

## Select and combine documents

Inspect existing RFCs, Technical Designs, and ADRs for the same feature or decision first. Reuse, update, or link relevant records instead of starting a duplicate. Keep one document authoritative for each part of the specification. A linked document should add its own decision or implementation detail, not repeat the parent's content. Do not create a document for every issue or subtask.

| Document | Choose it when | Keep it focused on |
| --- | --- | --- |
| No durable document | A small local fix has defined expected behavior and is adequately captured by its issue and PR. | The issue and PR carry the change and verification. Design reasoning can remain in the implementation discussion. |
| Technical Design | A bounded feature or sub-feature needs investigation, explicit trade-offs, and verification after its goals and contracts are understood. | How to implement this increment, its acceptance criteria, boundaries, and verification. Link its parent RFC or feature and do not repeat that proposal. |
| RFC | A substantial feature, public contract, migration, authentication or authorization change, or decision across packages or consumers needs agreement on scope and behavior. | Why it matters, what will change, affected consumers, contracts, alternatives, acceptance, and how the result will be verified. |
| ADR | One significant architectural choice has lasting consequences for system boundaries, data ownership or isolation, security, reliability, integrations, or long-term change. | The decision, why it was needed, credible alternatives, and consequences. Do not turn it into a feature specification or implementation plan. |

Use linked documents only when each serves a distinct purpose. An RFC can establish substantial scope and contracts, with a Technical Design linked for a bounded implementation. Add an ADR only when one important architectural choice needs a durable rationale beyond those documents. Link an ADR to its RFC or Technical Design instead of copying their proposal. Arena candidates are inputs to the selected document, not a document type.

RFC acceptance establishes a design direction. It does not prove implementation, migration, deployment, or production availability. Track code, issues, PRs, reviews, and CI in GitHub; reconcile the durable document with delivered behavior and evidence after implementation.

## Writing conventions

- Write in English. Use Nuclino's title field as the title; do not repeat it as an H1 in the body.
- Keep author, date, status, and revision metadata out of the body. Use history, collection tracking, or native fields when configured.
- Keep the scope actionable and proportional. Remove optional or inapplicable sections, or briefly explain why an expected concern does not apply. Remove all prompts and placeholders before acceptance.
- Distinguish current observations, assumptions, proposed decisions, and verified outcomes. Planned tests are not executed evidence.
- Include explicit SQL or Drizzle schema when persistence changes, and concrete examples/contracts when an interface changes.
- Prefer one concrete decision per RFC. For a larger project, define a deliverable increment and separate future work.
- Use native Nuclino links for related RFCs, and replace Library working references once their targets have migrated. When multiple documents are used, do not duplicate specifications. State precedence where scopes overlap.
- Technical Designs can be reviewed before implementation and do not replace architectural review.
- Discuss a proposed ADR in document comments. Once accepted, treat it as a durable record. A later decision that changes it needs a new ADR linked to the superseded one.

## RFC template

Source: [Nuclino RFC `_TEMPLATE`](https://app.nuclino.com/t/b/36f5d6c0-a5ae-4762-849d-b7d9f1433040?n). Use this as a starting point: duplicate it into the RFC collection, rename it to `RFC: TODO: specific change`, and replace the prompts with decisions and evidence. Write in English so a developer or agent can implement it without conversation history. Keep the title in Nuclino's title field only; do not add a duplicate H1 or metadata header.

Keep the sections needed to assess the change. Use a short “Not applicable” with a reason when an expected concern does not apply; remove optional subsections rather than inventing work. A small decision can fit in one or two pages. A cross-package change needs enough detail to resolve its contracts and failure paths.

### 1. Summary and proposed decision

In one short paragraph, explain the concrete problem, the chosen change, and the resulting behavior.

Give one before/after example. Separate user requirements from implementation choices and assumptions. State what is proposed, what already exists, and what has actually been verified.

### 2. Problem, evidence and current behavior

Explain who encounters the problem, its trigger, impact, and why it needs solving now. Describe the current flow before introducing the solution.

| Evidence | Observed behavior | Consequence for this proposal |
| --- | --- | --- |
| TODO: Repository permalink at a commit, official documentation/version, reproducible result, or measured data | TODO: Fact, with uncertainty where relevant | TODO: Decision it supports |

Check the implementation branch, resolved dependency versions, actual migrations, and merged dependencies. A merged PR on staging does not prove a production release. Distinguish observations from inference. Do not invent performance numbers or package APIs.

### 3. Goals and scope

List the outcomes this increment must deliver, the systems it touches, and the explicit non-goals.

Separate:

- Required in this increment.
- Deferred to a named future decision.
- Assumptions that still need validation.

Describe whether related work is a prerequisite, already present on the integration branch, or independent. Future possibilities must not become implicit requirements.

### 4. User journey and examples

Describe the normal flow in the user's terms, from entry to completion. Include navigation, visible data, and the resulting state.

Cover relevant empty, loading, validation, permission, and failure states. Explain how a user recovers.

For developer-facing changes, show a realistic API or CLI example with expected output. For internal changes, show a concrete caller and its observable result. Include mobile behavior when the UI is affected.

### 5. Detailed design

Explain enough for an implementer unfamiliar with the conversation to produce the intended result. Define new terms and the ownership of each responsibility.

#### Components and affected files

| Component or package | Current responsibility | Required change |
| --- | --- | --- |
| TODO: Verified path | TODO: Existing behavior | TODO: Specific change or proposed new file |

Reuse existing architecture where it fits. Mark new paths as proposed. Avoid a second source of truth or unnecessary services.

#### Data model and invariants

When persistence changes, include the actual proposed Drizzle/SQL schema, not only a prose list of columns. Define types, defaults, nullability, keys, indexes, foreign keys, checks, and deletion behavior.

State which invariant is enforced by the database, trusted server code, or runtime validation. Explain concurrency and recovery where they matter. TypeScript types and before hooks alone do not prove database constraints or atomicity.

#### Contracts and consumers

For each changed API, SDK, MCP, CLI, or serialized format, show input, success output, errors, and a realistic example.

| Consumer | Expected fields/behavior | Migration or compatibility proof |
| --- | --- | --- |
| TODO: Web, CLI, admin, SDK, automation, installed old client | TODO: Required/optional fields and semantics | TODO: Concrete change or test |

Define omission versus null, ordering, dates, identifiers, and wire error/status behavior. Do not expose internal rows as public contracts without an explicit projection.

#### Access, failure and recovery

Define who may read or mutate, the authoritative authorization boundary, session handling, and resource ownership when relevant.

Describe external-call budgets, retry behavior, idempotency, duplicate/concurrent requests, and partial failure where applicable. Do not promise background completion without a durable mechanism.

### 6. Compatibility, migration and adoption

Explain what continues working, what changes, and what breaks, including already-installed clients and persisted data.

Specify schema/data migration, backfill/import, rollout order, branch dependencies, and release/version requirements. Define the rollback strategy and any irreversible boundary. Identify documentation or user guidance that must change.

Do not require a compatibility layer for users that do not exist; do not assume an empty user base without confirming it.

### 7. Alternatives, drawbacks and prior art

| Option | Benefits | Costs or limitations | Decision and reason |
| --- | --- | --- | --- |
| Keep current behavior | TODO: Benefit | TODO: Cost | TODO: Why sufficient or insufficient |
| Proposed design | TODO: Benefit | TODO: Cost | TODO: Why selected |
| Credible alternative | TODO: Benefit | TODO: Cost | TODO: Why rejected or deferred |

Explain maintenance cost, operational dependencies, and meaningful security/privacy/performance implications. Compare actual alternatives, not deliberately weak options. If using another project's design, explain what experience or constraint transfers to ours.

### 8. Validation and acceptance

Define observable pass/fail criteria for the important journeys and invariants.

| Scenario | Expected result | Test level and evidence |
| --- | --- | --- |
| TODO: Successful journey | TODO: Observable result | TODO: Integration/E2E target |
| TODO: Invalid input or denied access | TODO: Error and no unintended mutation | TODO: Direct server test plus UI where relevant |
| TODO: Failure, retry or concurrent request | TODO: Recovery/invariant | TODO: Appropriate real boundary test |
| TODO: Existing consumer | TODO: Preserved behavior | TODO: Old-client/candidate-server coverage where needed |

Use focused unit tests for meaningful logic, integration tests for database/API boundaries, and E2E tests for the complete changed user journey. A server-side router test is not an HTTP CLI test; a mocked database does not validate PostgreSQL constraints.

Specify deterministic fixtures, isolated test data, setup/cleanup, secrets/configuration, and CI execution. Reuse existing scripts; propose and name missing scripts explicitly. Identify what is mocked and why. Never claim planned tests were executed.

Record exact validation evidence in the implementation PR and completion handoff. Skip unrelated test layers with a reason rather than requiring every possible suite.

### 9. Implementation and delivery plan

1. TODO: Resolve blocking design questions and confirm the implementation baseline.
2. TODO: Prepare schema/contracts and their required migration.
3. TODO: Implement the smallest complete vertical flow, including affected consumers.
4. TODO: Run the agreed integration/E2E and compatibility checks.
5. TODO: Deploy in the required order and verify the target environment.
6. TODO: Update the RFC with actual outcomes, deviations, and implementation/release links.

State who implements, who reviews, and which decisions David must make. Track tasks and PRs in GitHub; keep architectural decisions here. Estimates, when supplied, must be marked as estimates with assumptions.

### 10. Open questions and decisions

| Question | Blocking stage | Proposed answer or evidence needed | Decision owner |
| --- | --- | --- | --- |
| TODO: Specific unresolved choice | TODO: Before acceptance, before implementation, before release, or deferred | TODO: Recommendation and tradeoff | TODO: Person or role |

Move resolved answers into the relevant design sections. If none remain, state that explicitly. A question that changes scope or business behavior goes to David; an implementation detail already authorized by the RFC can be resolved with evidence.

### 11. References and delivery evidence

Link the official documentation for the installed versions, code permalinks, related Nuclino RFCs, implementation PRs, and release/test evidence.

Explain what each material source supports. Mark unverified claims and date-sensitive findings. After implementation, record the actual shipped behavior and notable deviations; do not leave future-tense claims that contradict the release.

Keep generic editing history and author/date/status metadata out of the body. Use Nuclino history, collection tracking, or native fields when configured.

## Technical Design template

Source: [Nuclino Technical Design `_TEMPLATE`](https://app.nuclino.com/t/b/e7355c1f-c370-48e5-a1fe-923d7a25633e?n). Duplicate it in the collection, replace the guidance with the design, and use a descriptive title.

This template is for a bounded technical feature or sub-feature. Link its parent proposal instead of repeating it. If the design introduces a new public contract or changes a significant parent decision, surface that decision through the RFC process.

Keep the document proportional to the work and remove optional sections that add no useful information. Use the item title without a repeated H1. Omit author/date/status metadata blocks.

### Summary

TODO: Explain the problem, proposed approach, and observable outcome in one or two paragraphs. Clearly distinguish proposed behavior from what already exists.

### Context and scope

TODO: Link the parent RFC or feature, implementation issue, and relevant existing contracts. Explain why this sub-feature is needed and which consumers it serves.

TODO: State the goals and explicit non-goals. Identify inherited decisions that this design must respect, and the decisions this document actually needs to make.

### Requirements and acceptance criteria

TODO: Describe externally observable behavior, important failure paths, and constraints. Use concrete criteria that can be verified, rather than prescribing every implementation detail.

| Scenario | Expected behavior | Evidence |
| --- | --- | --- |
| TODO: Main use case | TODO: Observable outcome | TODO: How it will be verified |
| TODO: Relevant failure | TODO: Failure and recovery behavior | TODO: Verification |

### Existing capabilities and research

TODO: Explain the project abstractions and supported dependency capabilities examined before proposing new code. Cite current primary sources for technology-dependent choices. Verify compatibility with the versions actually used; do not copy routine version inventories into this document.

TODO: Separate confirmed facts from assumptions. A similar upstream issue is a lead, not proof of a current limitation.

### Proposed design

TODO: Describe responsibilities, boundaries, and end-to-end behavior. Explain inputs, outputs, validation, and interactions with existing components. Include a small example or diagram only when it improves understanding.

TODO: Identify which existing building blocks are reused or improved. Keep consumer-specific presentation, authentication, and orchestration separate from reusable operations where appropriate.

TODO: Describe important contracts and invariants without an exhaustive file tree, full implementation listing, or speculative abstraction framework.

#### Failure handling and recovery

TODO: Explain what can fail, what state remains after failure, what the caller receives, and whether an operation can be retried safely. Cover partial completion, cancellation, timeouts, or cleanup only where relevant. Do not promise rollback of effects that cannot actually be reversed.

#### Data and operational concerns, when relevant

TODO: Cover isolation, credentials, external services, concurrency, compatibility, and resource lifecycle to the extent required by this design. Remove this subsection when it has no material content.

### Alternatives and trade-offs

TODO: Compare credible alternatives, including reusing existing behavior or doing nothing when applicable. Explain why the proposal fits the requirement and what it costs. Keep this section concise if the choice is straightforward.

### Verification strategy

TODO: Explain how acceptance criteria will be demonstrated. Distinguish focused tests from integration and consumer-level verification. State which dependencies are real, which are simulated, and what each test can and cannot prove.

For CLI test infrastructure, explicitly identify the artifact under test: source execution, a local build, a locally packed archive, or a published package. Do not treat these as equivalent. Specify temporary environments, real filesystem/process/network behavior, fixtures, assertions, cleanup, bounded execution, and useful failure artifacts as applicable. Remove this paragraph for unrelated designs.

TODO: State where verification runs and which failures block delivery. Planned tests are not executed evidence; report actual results in the implementation PR.

### Delivery and documentation

TODO: Describe only the meaningful implementation increments and dependencies. Keep task assignment and changing progress in the linked issue.

TODO: Explain rollout or migration needs if applicable, and where operational instructions or user-facing documentation will live. Link to those instructions rather than maintaining duplicate command lists.

After implementation, reconcile the design with delivered behavior and distinguish any deferred parts. Preserve useful rationale and keep the issue/PR as the execution record. Do not silently present proposed behavior as shipped.

### Open questions

TODO: List unresolved decisions and what evidence or answer will resolve them. Identify which ones block implementation. Remove this section when resolved.

### References

TODO: Add the parent RFC or feature, implementation issue, relevant public contracts, and primary research sources.

## ADR template

Source: [Nuclino ADR `_TEMPLATE`](https://app.nuclino.com/t/b/02c12f33-50f4-4688-9864-bc8bc3c0cfc3?n). Use it for one architectural decision with meaningful, lasting consequences. Keep the record as concise as the evidence allows. Remove this guidance and any optional sections before accepting the ADR. Do not repeat the Nuclino title in the body or add author/date/status metadata.

### Context and problem

What decision must be made, and why now? State the scope of the decision, the current constraint or problem, and the requirements that materially affect the choice. Link to an RFC or issue for product requirements instead of repeating them.

### Decision drivers

Optional. List only the factors that distinguish the options, such as data isolation, security, reliability, operational ownership, compatibility, or ability to evolve.

### Considered options

Describe the credible alternatives, including the status quo when relevant. Compare their meaningful tradeoffs. A concise table is usually enough.

| Option | Advantages | Costs and risks |
| --- | --- | --- |
| [Option] | [Relevant benefit] | [Relevant cost or risk] |

Do not invent alternatives just to fill a list. Explain why a plausible option was not selected.

### Decision

State the selected choice in one direct sentence, for example: “DeesseJS uses [choice] for [scope].” Explain why it best meets the decision drivers and state any important boundary or exception. During review, make clear in the prose that this is a proposal; after acceptance, keep the accepted decision unambiguous.

### Consequences

Record the effects the project accepts.

- Positive: [What this choice enables or improves.]
- Negative or limiting: [What becomes harder, constrained, or more expensive.]
- Required follow-up: [Only work necessary to realize or safely operate the decision; link issues or designs.]

Include both benefits and costs. Distinguish known effects from assumptions that still need validation.

### Confirmation

Optional. Explain how a future change or review can tell whether the implementation still follows this decision. Link a meaningful test, invariant, operational check, or review criterion. Do not claim a check exists unless it has been verified.

### Related decisions and material

Link related ADRs, RFCs, Technical Designs, issues, and primary documentation. State whether this ADR supersedes an earlier decision. If a later ADR supersedes this one, link it when that decision is made.

### Revisit when

Optional. Name a concrete change in requirements or evidence that would justify reopening this decision. Avoid calendar-based review dates unless the decision truly expires.
