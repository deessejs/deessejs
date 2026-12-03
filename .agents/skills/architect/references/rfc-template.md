# RFC template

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
