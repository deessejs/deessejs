# Documentation

Route user-facing documentation work in `apps/docs` one stage at a time. This playbook owns sequencing, routing, and stop rules. Focused skills own planning and authoring; the existing [Verify playbook](verify.md) owns independent journey and lookup verification. Use the [documentation reference](../../docs-workflow/references/information-architecture.md) for editorial rules, page conventions, Fumadocs mechanics, and verification criteria.

## Choose the entry stage

- **Map:** use [docs-planning](../../docs-planning/SKILL.md) when the request asks what documentation should exist, how areas should group, or for a navigation/page/link map. Output the map only, then stop.
- **Outline:** use [docs-planning](../../docs-planning/SKILL.md) for a page brief or outline. Start from an approved/provided map when available. Output the outline and verification plan only, then stop.
- **Author:** use [docs-workflow](../../docs-workflow/SKILL.md) when the user asks to draft or change page content and the page scope is clear. Use an approved outline for new pages. A small correction to a named existing page can start here without repeating site-wide IA.
- **Verify:** use [Verify](verify.md) for an independent review of a drafted or changed page, a reader journey, or a reference lookup. Use its documentation criteria. Report findings; apply fixes only when the request also authorizes edits.

If the user explicitly requests several stages, proceed in order and make each handoff visible. Do not silently continue past a requested stop point. When a stage depends on missing decisions, provide the partial artifact and name the unresolved choice rather than drafting ahead.

## Handoffs and done criteria

| Stage | Handoff artifact | Done when | Stop point |
| --- | --- | --- | --- |
| Map | Evidence-backed surface, reader-task, category, page, and authoritative-link map, with coverage choices and open questions | Each candidate has a reader/task, evidence, and a justified full section, page, short orientation/link, or no-local-doc choice | No page prose or live sidebar changes |
| Outline | Page brief with reader, starting state, promise, title, stable slug proposal, prerequisites, links, ordered headings, and verification plan | The outline fits one page promise and page type, has discoverable routes, and can be reviewed before prose | No MDX draft |
| Author | Authorized MDX page edit plus evidence notes and scoped checks | Content matches the approved scope and local conventions; claims and links are traceable; actual checks are reported | No independent verification claim without a fresh replay |
| Verify | Independent replay or lookup record, findings, and check status | A reviewer reports the start, action or query, observed result, ambiguity, and evidence, or marks it inconclusive | Findings only unless fixes were authorized |

## Tiny route examples

- “What docs should we have for Desktop? Map only.” Start at Map, inspect whether the surface and reader task are real, return the coverage decision and links, then stop without an outline or page.
- “Give me an outline for the existing CLI scaffold guide.” Start at Outline using current CLI evidence and existing IA; do not rebuild the whole site's taxonomy or write MDX.
- “Fix this incorrect flag in the CLI reference.” Start at Author for that page, verify the flag against current CLI source and help, and do not redo site IA.
- “Check whether a new integration guide lets a reader connect successfully.” Start at Verify, independently replay the stated task and report evidence; do not rewrite the guide unless edits are requested.
- “Document a new reader choosing a public template, scaffolding from an empty directory, launching, and recognizing success.” If all stages are authorized, map, outline, author, then independently verify in sequence; authentication is an optional branch only if the task needs it. This synthetic example does not authorize actual pilot pages or execution.
