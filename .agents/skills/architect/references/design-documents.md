# DeesseJS design document policy

## Source and drift

Tracked guidance and templates are the complete working references for design-document construction. Hosted knowledge systems may be destinations for documents or optional context when task-provided or accessible, but they are not required to author or review them. Assume any hosted item may disappear without notice; repository workflows must remain usable without links, access, or recovery.

Use the tracked local template and policy. Consult task-provided or currently accessible context only when it materially informs the decision. If an external source required for a specific choice is unavailable, state that limitation and do not invent its contents. Local guidance does not claim an automated synchronization check.

| Document | Tracked local construction reference |
| --- | --- |
| Product specification | [GitHub Spec Kit feature specification template](https://github.com/github/spec-kit/blob/main/templates/spec-template.md) (use the template structure; do not install Spec Kit) |
| RFC | [DS Mode RFC authoring guide](../../deessejs-mode/references/rfc-authoring.md) and [RFC template](../../deessejs-mode/references/rfc-template.md) |
| Technical Design | [Technical Design template](technical-design-template.md) |
| ADR | [ADR template](adr-template.md) |

## Select and combine documents

Inspect existing RFCs, Technical Designs, and ADRs for the same feature or decision first. Reuse, update, or link relevant records instead of starting a duplicate. Keep one document authoritative for each part of the specification. A linked document should add its own decision or implementation detail, not repeat the parent's content. Do not create a document for every issue or subtask.

| Document | Choose it when | Keep it focused on |
| --- | --- | --- |
| Product specification | User-facing behavior is new or changing and the feature needs an explicit agreement on placement, scope, flows, or observable acceptance. | What users can see and do, user journeys, acceptance, assumptions, and open product decisions. Keep technical implementation out. |
| No durable document | A small local fix has defined expected behavior and is adequately captured by its issue and PR. | The issue and PR carry the change and verification. Design reasoning can remain in the implementation discussion. |
| Technical Design | A bounded feature or sub-feature needs investigation, explicit trade-offs, and verification after its goals and contracts are understood. | How to implement this increment, its acceptance criteria, boundaries, and verification. Link its parent RFC or feature and do not repeat that proposal. |
| RFC | A substantial feature, public contract, migration, authentication or authorization change, or decision across packages or consumers needs agreement on scope and behavior. | Why it matters, what will change, affected consumers, contracts, alternatives, acceptance, and how the result will be verified. |
| ADR | One significant architectural choice has lasting consequences for system boundaries, data ownership or isolation, security, reliability, integrations, or long-term change. | The decision, why it was needed, credible alternatives, and consequences. Do not turn it into a feature specification or implementation plan. |

Use linked documents only when each serves a distinct purpose. An RFC can establish substantial scope and contracts, with a Technical Design linked for a bounded implementation. Add an ADR only when one important architectural choice needs a durable rationale beyond those documents. Link an ADR to its RFC or Technical Design instead of copying their proposal. Arena candidates are inputs to the selected document, not a document type.

For RFC lifecycle, reasoning depth, readiness, independent walk-through, and repair, follow the [RFC authoring system](../../deessejs-mode/references/rfc-authoring.md). Its [worked example](../../deessejs-mode/references/rfc-worked-example.md) is illustrative. Use a reusable external technology guide only when it captures versioned, project-applied guidance; the [technology guide practice](../../deessejs-mode/references/technology-guides.md) defines its lifecycle and relationship to RFCs. Do not copy those guides into each RFC.

For user-facing work, the product specification is authoritative for behavior.
A Technical Design links to it and translates its requirements into an
implementation and verification approach. If implementation constraints would
change user-observable behavior, raise that as a product decision and update
the product specification before proceeding. A product specification does not
replace an RFC when the RFC criteria above apply; link them and keep their
scopes distinct. Do not create a product specification for a behavior-preserving
fix or refactor.

RFC acceptance establishes a design direction. It does not prove implementation, migration, deployment, or production availability. Track code, issues, PRs, reviews, and CI in GitHub; reconcile the durable document with delivered behavior and evidence after implementation.

## Writing conventions

- Write in English. Use Nuclino's title field as the title; do not repeat it as an H1 in the body.
- Keep author, date, status, and revision metadata out of the body. Use history, collection tracking, or native fields when configured.
- Keep the scope actionable and proportional. Remove optional or inapplicable sections, or briefly explain why an expected concern does not apply. Remove all prompts and placeholders before acceptance.
- Distinguish current observations, assumptions, proposed decisions, and verified outcomes. Planned tests are not executed evidence.
- Include explicit SQL or Drizzle schema when persistence changes, and concrete examples/contracts when an interface changes.
- Prefer one concrete decision per RFC. For a larger project, define a deliverable increment and separate future work.
- Use native links for related records when the destination supports them and the links are authorized. Do not make a local workflow depend on their continued availability. When multiple documents are used, do not duplicate specifications. State precedence where scopes overlap.
- Technical Designs can be reviewed before implementation and do not replace architectural review.
- Discuss a proposed ADR in document comments. Once accepted, treat it as a durable record. A later decision that changes it needs a new ADR linked to the superseded one.
