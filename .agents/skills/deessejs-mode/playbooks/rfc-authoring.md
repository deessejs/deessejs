# Author or review a Nuclino RFC

Use this route for RFC research, drafting, discussion, or review. Start with [DeesseJS mode](../SKILL.md), then choose only the relevant routes below. Keep Nuclino read-only unless the user explicitly authorizes a Nuclino edit.

## Establish evidence and lifecycle

1. Route questions about current repository behavior and rationale through [Investigation](investigation.md), using [how](../../how/SKILL.md) and [why](../../why/SKILL.md) as applicable. Read the actual tracked source for behavior. Record unavailable tools or sources precisely; never imply that a source was accessed when it was not.
2. Read [Architect](../../architect/SKILL.md) for substantial or nontrivial decisions and its [design-document policy](../../architect/references/design-documents.md). Use [Arena](../../arena/SKILL.md) only when materially different structures remain and choosing incorrectly would be costly. Skip it when there is no real competing design.
3. Before drafting or judging an RFC, read the live RFC collection lifecycle and approval guidance, the canonical [How to Write a DeesseJS RFC guide](https://app.nuclino.com/t/b/29b19bab-3bbe-485c-8e2e-a3c3b36a2e97?n), and the live [RFC `_TEMPLATE`](https://app.nuclino.com/t/b/36f5d6c0-a5ae-4762-849d-b7d9f1433040?n). Inspect closely related RFCs when useful. The live collection and template govern if they conflict with local skill guidance. If Nuclino is unavailable, state which item or capability could not be reached and use no invented substitute for its missing policy.
4. Distinguish research, drafting, discussion and approval, implementation authorization, and acceptance. Discussion is not approval; RFC acceptance sets design direction, not implementation authorization or proof of delivery. Follow the live collection for roles, states, comments, and approval steps.
5. Route actual `apps/docs` content through [Documentation](documentation.md), [docs-planning](../../docs-planning/SKILL.md), and [docs-workflow](../../docs-workflow/SKILL.md) as applicable. Nuclino decision records use Architect and the live RFC sources above, not the product documentation workflow. RFC review uses [review-pr](../../review-pr/SKILL.md) for a requested repository PR review and [Verify](verify.md) for applicable evidence or documentation criteria.

## Draft to the live guide and template

Do the repository and product research needed for a concrete, reviewable recommendation. Include relevant external sources and links for claims that need them, with enough evidence to distinguish verified current behavior from inference and proposal. Follow the live collection's format, labels, status, and approval conventions. Use native Nuclino links for related documents.

Write the complete proposed direction, scope, non-goals, affected consumers and surfaces, tradeoffs, concrete examples and contracts, acceptance criteria, and verification approach. Include only relevant sections, but remove every placeholder and unfinished prompt before presenting a complete draft. Do not leave ordinary implementation choices for the approver to invent. Mark genuine product decisions as decisions, with a recommendation and consequence. Do not claim planned checks ran or a proposal shipped.

RFC bodies describe the decision, not its repository provenance. Do not put repository paths, filenames, source links, PR links, or pinned commit links in the RFC body. Internal source inspection may substantiate a clearly labeled current-behavior statement without being cited there. Keep scope explicit and avoid duplicating an existing authoritative document.

## Record actual route use and learn from it

For each sampled eligible session or review, keep a short auditable record outside the RFC body: whether DS Mode and each applicable route or skill were actually opened; the selected route and reason; sources/tools blocked or unavailable; feedback or failure; and any concrete suggested skill correction. Availability does not prove a skill was loaded. Keep task-specific user transcript data out of this record.

Use a small manual sample, not a claim about all sessions. For each follow-up sample, report separately:

- **Routing:** successful observed DS Mode loads divided by eligible sampled sessions, plus the count of eligible sessions blocked or unavailable.
- **Output quality:** sampled RFC outputs meeting the live guide and template checklist divided by RFC outputs reviewed.

State sample size and window. Do not combine blocked/unavailable sessions with successful loads or imply that a small sample is a universal baseline. Do not add scripts, workflows, checks, telemetry, or global settings to collect evidence.

## RFC 039 first-use replay

The recorded RFC 039 authoring history shows that the author checked the live guide and template, while no DS Mode, Architect, or Arena loading is visible in the available record. This is a bounded observation from that history, not a universal baseline. Arena would be skipped for that work because no meaningful competing structures were being evaluated. Record the successful guide/template check as the applicable route evidence; do not infer missing skill use or claim a universal rate from this single replay.

## Enforcement boundary

Tracked root startup guidance and this playbook govern sessions that read repository instructions. They cannot force every T3 session to load those instructions. A universal default would require T3 launch-context changes, which are outside this repository workflow. Do not edit T3 configuration, instance or global settings, OpenBot, Dot, or user profile as part of this route.
