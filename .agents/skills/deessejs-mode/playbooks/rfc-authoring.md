# Author or review an RFC

Use this route for RFC research, drafting, discussion, or review. Start with [DeesseJS mode](../SKILL.md), then use the tracked [RFC authoring system](../references/rfc-authoring.md), [RFC template](../references/rfc-template.md), [worked design example](../references/rfc-worked-example.md), [source comparison](../references/rfc-source-comparison.md), and [technology guide practice](../references/technology-guides.md) when applicable. These local references remain sufficient when hosted systems are unavailable. Keep external records read-only unless the user explicitly authorizes an edit.

## Route the work

1. Classify the work with [Architect](../../architect/SKILL.md) and its [document policy](../../architect/references/design-documents.md): RFC for substantial cross-consumer behavior or architecture; a small issue/PR for a bounded fix; optional Product Spec for customer-visible needs; optional Technical Design for bounded implementation detail; ADR for one lasting accepted architectural choice. Link distinct records and name which one owns each decision. Never write an RFC just because a change is technically interesting.
2. Ground current behavior in source and contracts. Use [Investigation](investigation.md), [how](../../how/SKILL.md), and [why](../../why/SKILL.md) as useful. For nontrivial code investigation, use CodeGraph early when available and verify its findings in source. Distinguish observed facts, inference, assumptions, and proposals.
3. Research consequential or version-sensitive claims from primary sources and the repository's pinned versions. Use the [technology guide practice](../references/technology-guides.md) when a reusable external-technology lesson is needed. A source supports only the claims it actually states; record version, URL, access date, and limits.
4. Develop the RFC through the five reasoning passes in the authoring reference. The champion owns research, synthesis, drafting, dependency links, asynchronous progress, and agent-owned repairs. Specialists contribute bounded perspectives; their findings are integrated into one coherent proposal. Resolve routine engineering choices without transferring them to David.
5. Before asking the decision owner to read or approve, prepare an internally coherent draft and an independent reviewer walk-through. The reviewer must try to implement a representative consumer path from the text alone, without changing production. They report missing semantics, contradictory examples, ambiguous state/failure paths, unresolved dependencies, unverifiable acceptance, and unsupported assumptions. The champion fixes agent-owned gaps and asks for a fresh review of the revised draft. Do not call a document ready merely because it follows a template.
6. Classify every open item: agent-owned gap with named repair, or owner-dependent product/design tradeoff with evidence, recommendation, and consequence. Repair the former before handoff. Keep the latter visibly open, concise, and explicitly blocking only the decisions they block. A substantial RFC can remain in draft while evidence and design mature. Do not manufacture a time limit or request repeated broad reviews.
7. Ask David for a focused decision packet only when the draft is coherent: decision, why it is his decision, evidence, recommended option, credible alternative, consequence, and what work is blocked. His decision authority over consequential architecture remains intact. RFC discussion or design acceptance does not authorize implementation; wait for explicit scope approval before implementation.
8. Track outcomes that reveal repeated review/rework: independent walk-through findings by category, which were agent-owned versus owner-dependent, repair and re-review results, and later implementation discoveries attributable to missing RFC detail. Keep a small manual record in the document or delivery record; do not add telemetry or treat a passing checklist as proof of quality.
9. Route actual `apps/docs` content through [Documentation](documentation.md), [docs-planning](../../docs-planning/SKILL.md), and [docs-workflow](../../docs-workflow/SKILL.md) as applicable. RFC review uses [review-pr](../../review-pr/SKILL.md) for a requested repository PR review and [Verify](verify.md) for applicable evidence.

## Evidence and route-use record

For sampled sessions, keep a short auditable record: whether DS Mode and applicable routes were actually opened; route and reason; sources/tools blocked; review finding categories; ownership classification; repair and independent re-review outcome; and later discoveries that forced rework. Availability does not prove a skill was loaded. Keep task-specific user transcript data out of repository files and public PR text. This sample is learning evidence, not a universal score.

Use small manual samples, not claims about all sessions. Report separately:

- **Routing:** successful observed DS Mode loads divided by eligible sampled sessions, plus a separate count of sessions blocked or unavailable.
- **Output quality:** report sampled RFC count, independent walk-through findings by category and ownership, findings repaired before owner handoff, re-review result, and implementation-stage RFC omissions discovered. The guide/template checklist is a prompt for review, not a quality pass/fail substitute.

State sample size and window. Do not combine blocked/unavailable sessions with successful loads or imply that a small sample is universal. Do not add scripts, workflows, checks, telemetry, or global settings.

## Enforcement boundary

Tracked startup guidance governs sessions that read repository instructions. It cannot force every T3 session to load them. A universal default would require launch-context changes, outside this repository workflow. Do not edit T3 configuration, instance or global settings, OpenBot, Dot, or user profile as part of this route.
