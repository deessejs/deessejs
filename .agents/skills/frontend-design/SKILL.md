---
name: frontend-design
description: Choose an intentional visual direction for a requested frontend change while preserving DeesseJS identity and the existing design system.
license: Apache-2.0; see LICENSE.txt
---

# Frontend design

This DeesseJS adaptation is informed by Anthropic's `frontend-design` skill at commit `c82f95bc9d46711013adb11f692bcd915f559ce0`. It narrows the upstream guidance to this repository's design authority and scope rules. See the included license.

Use this skill when a frontend task needs a clear visual direction before implementation. Read the brief, the current interface, the owning workspace guide, and the repository `DESIGN.md` first. The user's scope and the repository design system take precedence.

## Set direction

1. Name the audience, task, and the one part of the interface that should carry the most emphasis.
2. Describe the visual direction in one sentence using the actual product, content, and documented design choices.
3. Keep the existing identity, semantic tokens, typography roles, components, and copy unless the user requested a redesign or copy change.
4. Make the smallest visual decisions that serve the requested task. Do not add a new font, palette, decorative motif, image, feature, or motion treatment without a concrete reason in the brief.
5. Before implementation, check that the direction still fits `DESIGN.md` and the established page. If it does not, revise the direction rather than overriding the system.

For a refinement, preserve existing content and behavior, and limit changes to the requested surface. Do not turn a polish pass into a redesign.

## Example

For a shared button specimen, keep the neutral DeesseJS palette and show emphasis through the existing semantic variants and focus treatment. Do not introduce a second brand palette to make the specimen feel distinctive.
