# ADR template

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
