# DeesseJS design document policy

## Source and drift

This guidance and the local templates are synchronized agent references for construction, not replacements for Nuclino. Nuclino collections and their `_TEMPLATE` items remain the working references. The local copies are maintained manually and have no automated sync check.

Use the local template without searching Nuclino just to find it. When Nuclino is accessible, read the live relevant collection guidance and inspect existing documents for the same feature or decision. If a live template materially differs, state the conflict and follow the live collection and template. If Nuclino is inaccessible, the local copy can guide a draft; say that its freshness could not be checked. Do not imply this repository copy is canonical.

| Document | Local agent template | Nuclino collection | Nuclino working template |
| --- | --- | --- | --- |
| RFC | [RFC template](rfc-template.md) | [RFCs](https://app.nuclino.com/t/b/079dc4f3-635a-4515-b3f6-65e2a2c1821b?n) | [RFC `_TEMPLATE`](https://app.nuclino.com/t/b/36f5d6c0-a5ae-4762-849d-b7d9f1433040?n) |
| Technical Design | [Technical Design template](technical-design-template.md) | [Technical Designs](https://app.nuclino.com/t/b/1db6c374-d48b-487c-a1ff-7aeea2853181?n) | [Technical Design `_TEMPLATE`](https://app.nuclino.com/t/b/e7355c1f-c370-48e5-a1fe-923d7a25633e?n) |
| ADR | [ADR template](adr-template.md) | [ADRs](https://app.nuclino.com/t/b/40508bfc-7d27-4a20-845e-d132ceb77312?n) | [ADR `_TEMPLATE`](https://app.nuclino.com/t/b/02c12f33-50f4-4688-9864-bc8bc3c0cfc3?n) |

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
