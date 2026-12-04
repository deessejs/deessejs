---
name: visual-review
description: >-
  Run an independent, screenshot-backed visual review of a changed DeesseJS
  interface. Use after implementation for UI pull requests, or when asked to
  review rendered UI. Pair with product-design. Do not use for documentation-
  only or backend-only changes.
---

# Visual review

This skill adds the missing visual evidence and review handoff to
[product-design](../product-design/SKILL.md). It is guidance for human judgment,
not an automated CI gate. Follow `DESIGN.md`, the owning workspace guide, and
the user's stated direction. Report observable findings, not taste alone.

## Stop/go workflow

1. **Brief and constraints.** Read the task brief and applicable project guidance.
   State the user, job, desired outcome, scope, non-goals, constraints, and
   acceptance criteria. Stop and ask for the missing decision if the brief,
   user direction, or job cannot be established. Do not invent product behavior.
2. **References.** Select a small number of references that answer a specific
   design question. Annotate what is relevant (for example, information
   hierarchy, density, interaction, or responsive behavior) and what must not be
   copied. Respect the product's existing visual system and the user's
   direction. If references conflict with them, resolve that before proceeding.
3. **Structure.** Define the information architecture, layout, navigation,
   hierarchy, and reachable states before visual polish. Include loading,
   empty, populated, error, permission, and constrained-viewport cases when
   applicable. If the route, structure, or a critical state is missing, stop
   implementation and return the gap for a decision.
4. **Prototype and reuse.** Work in the project's established components and
   design tokens first. Make a prototype or rendered slice when it helps answer
   a structural question. Record any new token or component need rather than
   adding one speculatively. Validate interaction and keyboard behavior as part
   of the implementation.
5. **Evidence.** Capture screenshots of the actual rendered interface before
   and after a UI change, at the relevant wide and compact viewports and for
   important states. Label viewport, state, and before/after clearly. Keep the
   evidence attached to or directly linked from the UI PR. Do not substitute
   mockups, source code, a CI badge, or a text description for rendered proof.
   Documentation-only PRs have no UI evidence requirement and must not invent
   screenshots or claim a visual review occurred.
6. **Independent review.** Review the screenshots and exercise the rendered
   interface independently from the implementation. Cover each materially
   changed viewport and state. Check layout, visual hierarchy, content fit,
   component reuse, interaction feedback, accessibility, and responsive
   behavior. Separate visual evidence from CI and functional evidence: CI can
   show that checks pass, and functional checks can show behavior works, but
   neither establishes visual quality.
7. **Findings and decision.** Report findings in priority order with severity,
   screenshot or rendered location, viewport and state, observable problem,
   user impact, and the smallest correction. Use P0 for blocked core use or
   severe accessibility failure, P1 for likely task failure or a missing
   critical state, P2 for meaningful friction or hierarchy problems, and P3
   for minor craft issues. If structure or a critical state is absent, mark the
   review **STOP** and return to design. Otherwise, fix actionable findings and
   review the updated screenshots. Mark **GO** only after layout, hierarchy,
   states, interactions, and screenshot proof have all been reviewed. Green CI
   alone is never a GO.

## Motion

Motion is optional. Add it only when a clear user benefit justifies its cost,
such as explaining a state change or preserving spatial context. Account for
frequency of use, speed, keyboard interaction, and interruption. Honor
`prefers-reduced-motion` and ensure the interface communicates the same state
without animation. A static response is the default when motion adds no clear
benefit.

## Example: managed database viewer

For a hypothetical data viewer at a nested route inside the managed-database
area, first establish how users reach the database and what viewing or editing
jobs are in scope. Sketch the route and navigation alongside the full-height
sidebar and main data surface. Define loading, no tables, populated table,
query error, permission denied, and narrow-screen behavior before styling.
Annotate references for table density, sidebar hierarchy, and responsive
navigation; reuse existing tokens and components. Review screenshots of wide and
compact layouts and the relevant states. This example proposes no product route,
feature, or visual evidence.

## Source notes

Emil Kowalski is a design engineer whose site says he worked at Linear and
Vercel. His articles inform the emphasis on articulating design reasons,
purposeful motion, and the practical concerns in drawer interactions. The
workflow above is a DeesseJS synthesis, not a workflow authored or endorsed by
Kowalski. For shared components, consult the official [shadcn Sonner
documentation](https://ui.shadcn.com/docs/components/aria/sonner) and the
implementation in this repository.

- [Agents with Taste](https://emilkowal.ski/ui/agents-with-taste)
- [You Don't Need Animations](https://emilkowal.ski/ui/you-dont-need-animations)
- [Building a Drawer Component](https://emilkowal.ski/ui/building-a-drawer-component)
- Optional: [7 Practical Animation Tips](https://emilkowal.ski/ui/7-practical-animation-tips)
