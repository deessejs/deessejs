# Technical Design template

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
