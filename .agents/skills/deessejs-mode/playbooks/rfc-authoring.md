# Author or review an RFC

Use this route for RFC research, drafting, discussion, or review. Start with [DeesseJS mode](../SKILL.md) and use the tracked [RFC authoring guide](../references/rfc-authoring.md) and [RFC template](../references/rfc-template.md). These local references are sufficient to work if hosted systems or records are unavailable or deleted. An external document system may be the requested destination for an RFC, but it is not required to know how to author one. Keep external records read-only unless the user explicitly authorizes an edit.

## Route the work

1. Route questions about current repository behavior and rationale through [Investigation](investigation.md), using [how](../../how/SKILL.md) and [why](../../why/SKILL.md) as applicable. Read tracked source for current behavior. Record unavailable tools or sources precisely.
2. Read [Architect](../../architect/SKILL.md) for substantial or nontrivial decisions and its [design-document policy](../../architect/references/design-documents.md). Use [Arena](../../arena/SKILL.md) only when materially different structures remain and choosing incorrectly would be costly. Skip it when no meaningful competing design is being evaluated.
3. Use task-provided or currently accessible context only when the decision requires it. Distinguish research, drafting, discussion, approval, implementation authorization, and acceptance. Discussion is not approval; acceptance of a design does not itself authorize implementation or prove delivery. If an external policy source is unavailable and materially necessary, name the precise limitation rather than inventing its contents.
4. Route actual `apps/docs` content through [Documentation](documentation.md), [docs-planning](../../docs-planning/SKILL.md), and [docs-workflow](../../docs-workflow/SKILL.md) as applicable. RFC work uses Architect and the local references above. RFC review uses [review-pr](../../review-pr/SKILL.md) for a requested repository PR review and [Verify](verify.md) for applicable evidence or documentation criteria.

## Evidence and route-use record

For each sampled eligible session or review, keep a short auditable record: whether DS Mode and each applicable route or skill were actually opened; the selected route and reason; sources/tools blocked or unavailable; feedback or failure; and any concrete suggested skill correction. Availability does not prove a skill was loaded. Keep task-specific user transcript data out of repository files and public PR text.

Use small manual samples, not claims about all sessions. Report separately:

- **Routing:** successful observed DS Mode loads divided by eligible sampled sessions, plus a separate count of sessions blocked or unavailable.
- **Output quality:** sampled RFC outputs passing the local guide and template checklist divided by RFC outputs reviewed.

State sample size and window. Do not combine blocked/unavailable sessions with successful loads or imply that a small sample is universal. Do not add scripts, workflows, checks, telemetry, or global settings.

## Enforcement boundary

Tracked startup guidance governs sessions that read repository instructions. It cannot force every T3 session to load them. A universal default would require launch-context changes, outside this repository workflow. Do not edit T3 configuration, instance or global settings, OpenBot, Dot, or user profile as part of this route.
