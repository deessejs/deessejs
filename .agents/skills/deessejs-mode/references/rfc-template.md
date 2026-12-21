# RFC: [specific change]

## 1. Summary and proposed decision

State the problem, recommended change, and resulting behavior. Include a concise before/after example where useful. Separate verified facts, requirements, assumptions, and proposals.

## 2. Problem, evidence, and current behavior

Who encounters the problem, under what conditions, and with what consequence? Describe the current flow before the proposal. Support consequential claims with evidence and explain what each source establishes.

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

Describe entry, normal flow, completion, and resulting state. Cover relevant empty, loading, validation, denied, failure, and recovery states. For developer-facing changes, show a realistic caller and expected result.

## 5. Detailed design

Explain the recommended direction, terms, ownership, and affected boundaries. Label proposed additions as proposed.

### Affected components and responsibilities

| Component or surface | Current responsibility | Proposed change |
| --- | --- | --- |
| [component] | [verified current behavior] | [specific change] |

### Data and invariants

Include exact data shape, constraints, ownership, authorization, concurrency, migration, rollout, rollback, and recovery where applicable. Name which guarantees are enforced by the database, trusted server logic, or runtime validation.

### Contracts and consumers

For each changed API, SDK, CLI, MCP tool, or serialized format, define ownership, typed input, defaults, success output, errors, authorization, side effects, compatibility, and a complete example.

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

Compare real alternatives and material operational, security, privacy, reliability, and performance effects.

## 8. Validation and acceptance

Define observable pass/fail results for important journeys and invariants. Specify appropriate test levels, fixtures, isolation, cleanup, configuration, CI path, and unverified assumptions. Never report planned checks as run.

| Scenario | Expected observable result | Verification evidence or plan |
| --- | --- | --- |
| Successful flow | | |
| Invalid or denied request | | |
| Relevant failure or retry | | |
| Existing consumer compatibility | | |

## 9. Implementation and delivery plan

List a small ordered plan, responsible roles, review needs, dependencies, and decision points. State who implements and reviews and which choices require the decision owner's authority. Keep estimates labeled with assumptions.

## 10. Open questions and decisions

Include only genuine unresolved product or business choices. Move resolved answers into the relevant design section.

| Question | Blocking stage | Recommendation or evidence needed | Decision owner |
| --- | --- | --- | --- |
| | | | |

If none remain, say so explicitly.

## 11. References and delivery evidence

List relevant public sources and explain what each supports. Do not include repository paths, filenames, code links, PR links, or pinned commits in the RFC body. Track actual implementation, review, test, and release evidence in the authorized delivery record. Remove this prompt and any unused sections before presenting the final RFC.
