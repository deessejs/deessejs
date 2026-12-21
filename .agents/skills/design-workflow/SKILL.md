---
name: design-workflow
description: >-
  Turn a user problem, desired outcome, or product idea into a practical,
  complete interface design grounded in the existing DeesseJS routes, shells,
  design system, and Storybook components. Use before implementing a new or
  changed user-facing flow, screen, page composition, or component arrangement.
---

# DeesseJS interface design workflow

Use this workflow to design the experience before implementation. It complements
[Product Design](../product-design/SKILL.md), which remains the entry point for
user-facing product decisions and implementation. Follow the repository's
[design system](../../../DESIGN.md), the affected app's `AGENTS.md`, and the
existing component behavior as the sources of truth. This skill guides judgment;
it does not enforce behavior by itself.

For new or changed user-facing behavior, begin with a product specification in
the Nuclino Product Specs collection before composing screens or choosing
technical structure. Reuse or update the feature's existing spec. Use the
[GitHub spec template](https://github.com/github/spec-kit/blob/main/templates/spec-template.md)
as the structure; Spec Kit installation is not required. The spec records
actual placement, scope, user flows, observable acceptance, assumptions, and
open decisions. If Nuclino cannot be verified or accessed, stop the dependent
document write and provide the complete draft for review without inventing a
destination link. Technical feasibility that changes user-visible behavior
must be escalated as a product decision. Behavior-preserving fixes and
refactors do not require a new spec.

## 1. Frame the job and its success

Before choosing a layout, write down:

- **Actor:** who is doing the work, including relevant guest, signed-in, role,
  or organization context.
- **Job:** what they need to do and what product object or information they use.
- **Desired outcome:** what changes when the job succeeds and how the person can
  recognize success.
- **Scope:** requested surfaces, required states, and explicit non-goals.

Use the brief and current repository evidence. Ask about only decisions that
change scope, destinations, permissions, or consequential behavior. Record
unresolved product decisions as questions instead of inventing policy.

## 2. Map the journey before drawing

Inspect the app guide, current route tree, route modules, relevant layouts, and
the existing screen. Map the start state, user actions, destinations, and
success scenario. Include the necessary intermediate and failure states, such
as empty, loading, error, permission, and responsive navigation states.

Before drawing, trace the user's intent to the decision they need to make, the
content they need, and the actions, destinations, and states that complete the
job. Check that each necessary route or surface exists. Design a missing one
when it fits the authorized scope; otherwise call out the gap in the handoff
and do not present that part of the journey as complete.

Make every visible CTA and link lead somewhere meaningful. For each one, name
its destination or mark the fallback explicitly as out of scope. If a necessary
page is missing, include it in the proposed design when it fits the authorized
scope. Otherwise, state the missing destination and its scope impact. Never
draw a dead button to imply a journey is complete.

For example, “find and read a knowledge-base article by topic” may use the
existing topic index at
`apps/web/src/app/(content)/knowledge-base/topics/[topic]/page.tsx`. An existing
index can cover topic navigation without creating another destination. Do not
add a “View all topics” button unless it has a real destination.

## 3. Choose the surface and composition

Use one DeesseJS design system with two distinct composition guides:

- **Public `apps/web`:** discovery and editorial reading. Make the subject,
  useful choices, and hierarchy clear; let real content lead.
- **Authenticated `apps/app`:** repeated operations. Support scanning, focused
  actions, and a stable workspace shell that keeps navigation predictable.

These are different product contexts, not different design systems or themes.
Light and dark are modes of the same semantic roles and component behavior.
Keep shared shell decisions separate from screen composition: identify what
belongs to the app layout, header, navigation, or footer, then identify what
belongs only to the route and its local sections.

Unless the request includes a shell redesign, inspect and carry forward the
existing shell and its responsive or account-state variations. The public web
shell is assembled in `apps/web/src/app/layout.tsx` from `SiteHeader` and
`AppFooter`; the authenticated workspace has its own sidebar and `AppHeader`.
Do not invent brand chrome or mix those shells. Do not add a route eyebrow,
breadcrumb, or extra navigation label above the page title by reflex. Use one
when it adds needed context or orientation, and make navigation lead somewhere
useful.

For a full-page concept, include the relevant shared shell in the full frame,
including navigation, header, and footer where the surface has them. Keep the
public shell distinct from the authenticated workspace shell. If no shell has
been approved, identify the displayed shell as a draft in the design and
handoff. Do not crop shared chrome in a way that makes a partial page look
complete.

Useful repository examples:

- Public template catalogue: `apps/web/src/app/(product)/templates/page.tsx`
  is a discovery page with category filtering, search, catalogue content, and
  empty states. Its public shell comes from `apps/web/src/app/layout.tsx`.
- Dashboard project list: the organization workspace shell is composed in
  `apps/app/app/(protected)/(workspace)/[organization_slug]/layout.tsx`; the
  project route at
  `apps/app/app/(protected)/(workspace)/[organization_slug]/projects/page.tsx`
  loads route data and passes it into the screen. Design for repeat use within
  that stable navigation context.

Do not make these examples templates to copy mechanically. Use them to see how
the two contexts affect hierarchy, navigation, and information density.

## 4. Design in Paper

Paper is the visual design authority for proposed or approved palettes, layout
hierarchy, and visual specifications. Existing product code can show the
current baseline and help assess feasibility, but it does not decide visual
intent. The repository and Storybook remain the authority for implemented
behavior and component APIs. Design decisions flow from the design into the
implementation handoff.

Before editing a Paper file, inspect its pages, relevant foundation boards,
tokens, and components, and review a screenshot when available. Reuse existing
components and linked instances when they fit. Keep distinct foundation areas
on separate Paper pages, for example Colors, Spacing, Typography, and Radii.
Show light and dark palettes together on the Colors page when both apply. Keep
component designs and page compositions on their own relevant pages. Do not
put every foundation and composition on one page or use multiple artboards on a
catchall page in place of separate pages.

Use plain, factual page, artboard, and section titles without em dashes,
marketing claims, or defensive qualifiers. Keep visual labels audience
friendly. For example, label a spacing scale “Spacing” and show its values.
Paper canvases are for design decisions and representative user-facing
content. Keep implementation code, branch names, paths, commit details, CSS or
utility-class terminology, and engineering provenance out of canvas labels and
notes. User-facing content belongs in the design, including real installation
instructions or code snippets that a reader would use in a README. Put source
provenance and implementation translation notes in the PR or technical
handoff.

After editing, review the affected pages and a screenshot when available.
Check that the page breakdown uses actual pages, titles and labels follow these
rules, and existing linked instances remain in use where appropriate.

For detailed foundation examples, visual review criteria, and the handoff
checklist, including the design quality gates, use the
[Paper design handbook](references/paper-design-handbook.md).

## 5. Inventory and select components

Consult Storybook before deciding how to compose a screen. Inventory existing
primitives and relevant section stories, then verify their actual behavior in
`packages/ui` or the owning app source. Storybook documents examples; source and
the owning app guide define actual behavior.

Before assembling the Paper composition, inspect available linked Paper
components as well as Storybook. Reuse an existing instance when its purpose
and behavior fit. Decide whether each repeated pattern is a shared component,
a route section, or local content based on its real reuse and behavior. Do not
make a lookalike that implies unsupported behavior or turn every repeated shape
into a primitive.

When primitive components are part of the deliverable, give each primitive
its own actual Paper page. Use the handbook taxonomy to separate those pages
from composed components, shared shells, and route sections.

Apply the smallest suitable reuse choice:

1. Reuse an existing primitive when its purpose and interaction match.
2. Add a state or variant to that primitive when the difference is a reusable
   presentation or interaction of the same purpose.
3. Compose primitives into a reusable component when multiple screens need the
   same meaningful unit and behavior.
4. Compose a route-specific section when it is a useful group but not a shared
   primitive.
5. Keep a one-off local when reuse would add indirection without a second real
   use or stable shared responsibility.

Share UI primitives by identical purpose, not because unrelated sections happen
to look alike. Prefer the existing shadcn primitives and semantic tokens from
`packages/ui`; do not introduce raw colors or duplicate components for light and
dark mode. Keep app-specific shells and compositions distinct where their jobs
differ.

When Storybook has no relevant example, inspect the component exports and source
before proposing a new primitive. Paper is optional for exploring meaningful
composition alternatives. Reuse linked component instances when that is
relevant. Paper is not a source of component behavior and must not replace the
repository or Storybook. Do not edit Paper as part of this workflow unless the
user separately asks for it.

## 6. Specify an effective composition

Describe the screen in terms of user content, hierarchy, actions, and states,
not decoration. Use realistic content and values so line length, density,
labels, and the most important action can be judged. Make the primary task
visually clear, group related information, and give empty states a useful next
step that has a real destination or action.

For catalogues and other collections, one real record is evidence for one
record, not for the complete collection. Use source-backed inventory when
available. If representative sample content is needed to judge layout, make
clear that it is sample data and keep it distinct from shipped inventory. The
handbook's examples show how to exercise realistic density without treating a
sample count as a universal requirement.

Keep decoration subordinate to the task. State practical checks for narrow and
wide layouts, keyboard order, visible focus, and essential interactions. Check
long labels or content and confirm that controls remain understandable and
usable. Consider light and dark as alternate modes of the same composition,
where the changed surface or state makes that check relevant.

Before handoff, walk through the experience as a visitor and apply the handbook
quality gates. Judge whether the complete page and content support the task,
not only whether individual components look polished.

## 7. Keep Storybook and the application honest

When implementing the approved composition, consult the existing Storybook
stories and record meaningful variants and states there when the change adds or
changes a reusable component. Reuse story fixtures and rendering components.
Provide injected data and local fake callbacks; a Storybook render must not need
auth or network traffic. For example, a Header story can show one Header with
guest and signed-in states, plus the mobile-open state when relevant. Give it
fake account data. Keep session lookup in the existing page or layout, which
passes session-derived props under that app's rules.

Storybook can establish a component's isolated behavior and document its states.
It cannot establish that the actual route, navigation, page data, and app shell
work together. Check the end-to-end journey in the actual app when implementation
and browser access are in scope. Report separately what was inspected in source,
Storybook, the app, and CI. Do not claim a visual or interaction check that was
not performed.

## 8. Hand off a reviewable design

Keep the handoff concise and include:

- Actor, job, success scenario, and scope.
- Proposed routes, destinations, shell ownership, and important states.
- What is reused, extended, composed for reuse, or kept local.
- Responsive and keyboard checks that matter to the flow.
- Which content is real or representative, and any missing routes, states, or
  unverified component behavior.
- Evidence consulted and any unresolved real product decisions.

If the same usability problem recurs, capture a clear reusable rule with a
counterexample in the narrowest existing guidance. Do not turn one screen or
one preference into a universal rule without evidence.
