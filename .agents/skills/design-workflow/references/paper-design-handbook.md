# Paper design handbook

Use Paper to make visual decisions reviewable. The goal is a clear design that
helps a reviewer decide what should look and feel different, not a collection
of tidy boards or a showcase detached from product use.

## Decision authority

- **Paper describes visual intent.** A design may be a proposal or reflect an
  established DeesseJS decision. Say which in the PR or technical handoff.
- **`DESIGN.md` describes current product design policy.** Start from its
  foundations and tokens. When a requested proposal differs, state the
  difference in the handoff so it can be decided deliberately. Do not silently
  turn a proposal into a new product rule or theme.
- **The app and Storybook describe shipped behavior.** Use their source and
  stories to check component purpose, API, and implemented states. A Paper
  specimen can propose a visual state; it cannot prove the live route behaves
  that way.
- **Existing code is evidence of the current baseline and feasibility.** It
  does not make an existing visual choice correct or settle a new visual
  question. Let the design make the visual decision, then hand that decision
  to implementation.

Keep branch names, paths, commits, CSS details, and translation notes out of
Paper. Put them in the handoff with source links and enough context to review
the change.

## A short working method

1. **Inspect first.** Read the relevant `DESIGN.md` guidance, Paper pages,
   tokens, linked components, and current screenshots. Inspect actual component
   behavior in Storybook or source when the design depends on it. View the
   whole page fitted to judge hierarchy, then view a screenshot at 1x to judge
   real text size, grouping, and alignment. A neatly organized page is not
   evidence that its design is visually effective.
2. **Name the decision.** Identify what the reviewer must choose: for example,
   which semantic color roles need adjustment, how groups relate, or whether a
   heading hierarchy works with realistic content. Mark a change as a proposal
   or an existing rule in the engineering handoff. If the design conflicts
   with current policy, describe the conflict there.
3. **Choose the smallest useful evidence.** Keep Colors, Spacing, Typography,
   and Radii on their own actual Paper pages when those foundations are in
   scope. Put each screen or component composition on a relevant page too.
   Show light and dark as values for the same semantic roles, not separate
   design systems. Reuse linked instances where they help demonstrate use.
4. **Use references to answer a question.** Select one or two relevant primary
   sources. Translate their principle into DeesseJS terms; do not import their
   brand, palette, token names, or scale. For a consequential choice that the
   sources and current design policy do not settle, ask for a decision in the
   handoff instead of inventing a rule.
5. **Show the foundation in use.** Pair scale or value comparisons with a
   realistic specimen that makes their effect understandable. Include only
   the states and content that help decide the design.
6. **Review and correct.** Use the checklist below at fit and 1x. Fix weak
   hierarchy, unclear relationships, illegible text, or implausible examples
   before calling the design ready for review.

## Design quality gates

Use the gates that fit the surface. They guide reasoning and evidence, not a
universal component inventory or a numeric score. Do not call a page complete
because its board is tidy or one example looks polished.

### 1. Connect intent to a complete journey

Before drawing, write down the chain:

| Question | What to identify |
| --- | --- |
| Intent | What is the person trying to accomplish? |
| Decision | What must they understand or choose? |
| Content | What information lets them make that decision? |
| Action | What can they do next? |
| Destination | Where does each action lead in the current product? |
| States | What changes for empty, loading, error, permission, or other relevant states? |

Check the current route map and source. If a necessary destination is missing,
design it when it fits the authorized scope. Otherwise describe the gap in the
handoff and leave the journey visibly incomplete. Do not draw a dead button or
make an unimplemented feature look available. Mark proposed routes or actions
as proposals in the handoff, with the real destination they would need.

**Example:** For template discovery, the decision is which template fits. A
card needs enough real or clearly marked sample content to support that choice;
its action leads to that template's actual detail route. If that detail route
does not exist, design it only when in scope. Never make every card lead to one
unrelated detail page just to suggest that navigation works.

### 2. Show the complete page and its shell

For a full-page concept, show a full frame with the relevant shared header,
navigation, and footer as well as route content. Use the actual public shell or
authenticated workspace shell where one exists. Keep shared shell decisions
distinct from route-local composition, and keep public editorial or discovery
layouts distinct from dense dashboard layouts. Both can use the same semantic
roles and light or dark modes.

If no shell has been approved, identify the frame as a draft shell with a plain
title such as “Draft public shell,” and note that status in the handoff. Do not
present a locally invented header or footer as established product chrome.
Keep the whole vertical frame visible in screenshots. If the artifact is only
a section study, name and describe it as a section study rather than implying
it is a complete page.

**Example:** A public catalogue frame includes its site navigation, catalogue
heading, filters, collection, pagination when relevant, and footer. A dashboard
frame uses its workspace navigation and route content. Do not paste the public
header over the dashboard to save time.

### 3. Use credible content at realistic scale

Inspect the real source and current product before deciding how much content
exists. One real record proves that one record exists; it does not describe the
full catalogue. When real inventory is sparse, use representative sample items
to test the design and clearly distinguish them from shipped inventory in the
handoff. Do not invent counts, links, capabilities, or status as product facts.

For a card catalogue, 9 to 12 varied sample cards can expose grid rhythm,
content density, wrapping, and common media differences. This is an example of
useful coverage, not a minimum or a rule for every page. Adjust the sample to
the task and expected density. Include the cases the layout must handle, such
as a long title, short and long descriptions, missing media, and varied
categories. Show empty or no-results and additional pages when those states
exist or are in scope. Only show working filters and pagination when their
behavior and destinations are established or explicitly part of the proposal.

**Do:** Label representative content as sample, vary its shape, and show a
no-image card beside cards with real imagery. **Do not:** repeat one real
record across a large grid, imply sample items are live inventory, or show
pagination with no destination.

### 4. Give a detail page the content visitors came for

Design the substance and hierarchy of the page, not just its title and a
generic feature summary. For a template detail page, show the template's actual
README content or representative content of comparable depth, with realistic
section headings, prose, lists, and end-user installation instructions. A
command a customer would copy is legitimate page content. Keep implementation
source, branch details, CSS, and author-only notes off the canvas.

Where they exist or are approved, show the template title, optional hero image,
real demo or site destination, and one clear primary action. Include a useful
copy-command action when the page presents an installation command. Account for
the absence of hero media or demo links without leaving a conspicuously empty
placeholder. Use actual destinations, and avoid duplicate primary actions.

**Do:** Let a visitor understand and use the actual README, including its
installation steps. **Do not:** replace that content with a thin “Included
areas” panel or show a demo link that has no real destination.

### 5. Decide component boundaries before assembly

First inventory the available linked Paper components and the relevant
Storybook and source examples. Reuse an existing native Paper instance when it
matches the intended purpose and behavior. A hand-drawn lookalike is not
evidence that a component is reusable or that its behavior exists. If a needed
instance is unavailable, state the gap in the handoff and make only the
composition that the current task supports.

Choose a boundary from actual repeated structure or behavior:

- A shared header or footer belongs to the shell when multiple pages use that
  same composition.
- A grid is often a route section that arranges content, not a primitive by
  itself. Reuse a grid component only when it has a stable, meaningful API and
  more than one real use.
- A repeated card can be a component when its content and behavior are stable.
  Give relevant variants real meaning, such as media present or absent.
- A filter area may compose a search field, checkbox facets, and pagination.
  Use the available controls and states; do not create a generic filter
  component unless its behavior is truly shared.
- A copy-command control should copy the displayed command and show its real
  feedback state. Do not add a second CTA that repeats the same action.

These are examples, not mandatory components for every page. Avoid both copied
lookalikes and overgeneralized components. Before assembly, decide what is a
shared primitive, a composed section, or local content. Describe limitations
and unverified behavior honestly in the handoff.

#### Keep the component levels distinct

For a primitive inventory, create a separate actual Paper page for each
primitive, such as Button, Badge, Checkbox, Input, and Label. Do not put these
unrelated building blocks together as artboards on a single “public journey
components” page. On each page, show the component's purpose and the variants
or states that matter to its real use. Derive those from the linked component
and source API; do not invent a `variant` prop for a component that has none.
For example, the current Button API has `variant` and `size`, while Input has
no variant API. Show states such as focus, disabled, checked, or invalid only
where the component supports them and the state helps a design decision.

Keep the design handoff clear about which source and linked Paper component
were used, and which props or variants the specimen represents. Put file
provenance and technical notes in that handoff, not in visual canvas labels.
The checked DeesseJS sources include the shared building blocks in
`packages/ui/src/components/` and component stories in `apps/storybook/stories/`.

Use the taxonomy below to assemble full page examples from actual linked
instances rather than drawing components that only look alike:

| Level | Examples | Design guidance |
| --- | --- | --- |
| Primitive | Button, Badge, Checkbox, Input, Label | Give each an independent Paper page when primitive design is in scope. Show the real semantic purpose, supported props, and relevant states. A Label names a form control; a Badge presents compact metadata such as a category or status. They are not interchangeable. |
| Reusable product component | Template Card, search or filter controls, copy or initialization command | Reuse a linked component when its actual API and behavior fit. Show real differences such as image present or absent, selected filters, and copy feedback. Do not imply that a control works when the source has no such behavior. |
| Shared shell | Public SiteHeader and AppFooter, authenticated workspace navigation and AppHeader | Start from the shell assembled by the app. Preserve its responsive, account, and navigation variations unless the request is to redesign them. Keep public and dashboard shells separate. |
| Page section | Catalogue heading, filter area, results grid, README content, detail sidebar | Compose linked primitives and product components into the section. A grid is usually a section layout, not automatically a reusable primitive. |

Only add a Steps page when a real, reusable step component exists or the task
explicitly proposes one. Otherwise, describe the sequence as a local page
composition and mark the component as proposed in the handoff. Do not say that
an arbitrary pattern ships in DeesseJS without checking its source and Storybook
entry.

**Do:** A catalogue section uses the existing search, filter, and card
components, then lays out linked card instances in the section grid. **Do not:**
redraw each card and filter as a similar-looking mockup and call the result a
reusable component system.

#### Apply the split to real page decisions

For a detail page, make the main action answer the visitor's intent and lead to
a real or explicitly proposed destination. A demo, source, deploy, or install
action is useful only when that destination or behavior exists. Avoid two
primary actions that lead to the same place. Keep the title, summary, available
actions, useful metadata, media, and substantive README content in a hierarchy
that matches what a visitor needs to decide. As one concrete reference, the
[Vercel Next.js SaaS Starter detail page](https://vercel.com/templates/next.js/next-js-saas-starter)
places template identity and summary with actions and metadata before the
description, feature list, stack, and setup content. Inspect its current page
as an example, not a layout specification to copy.

When filtering is part of the task, consider a compact small-screen control
that opens a focused panel or drawer. If changes require confirmation, make
Apply clear and show useful result-count feedback. If changes apply
immediately, show the updated results without a redundant Apply step. When
filters are applied, show their actual selected values so visitors can review
and remove them individually; offer a clear-all action when it helps. An active
filter count alone does not reveal what is selected. If the journey opens a
result and returns to the catalogue, preserve its applied filters and search
context on return. Reset them only through an intentional clear, reset, or new
context, and make that change clear. Distinguish the count of active filters
from the count of matching results, and show each result total once in its
context. Show facet counts or selection visuals only when they help the visitor
choose and the data is real. Baymard's
[filtering research](https://baymard.com/blog/ecommerce-filter-ui) discusses
visible selections and compact mobile filter interfaces; use it to inspect the
problem and alternatives, not as a universal rule for DeesseJS.

### 6. Finish the first pass, then walk it as a visitor

The first reviewable pass should show the complete intended journey and enough
realistic content to judge it. Do not polish one card while the rest of the
catalogue, shell, detail content, and states are still absent.

Review full-frame screenshots at page fit for the whole composition and at 1x
for readable text, alignment, and actual density. Walk through as an external
visitor: start at a real entry point, scan or read, take each relevant action,
and reach its actual destination or a clearly identified unresolved gap. Review
states that change the decision, including empty results, missing media,
pagination, and detail content when applicable. When browser review is in
scope, inspect the real app separately; a Paper image does not prove route,
keyboard, or interaction behavior.

## Foundation examples

### Colors

DeesseJS uses semantic color roles, with light and dark modes assigning values
to the same roles. Show matched roles side by side for each mode. Include
clearly labeled swatches for the relevant surface, text, action, border, focus,
and status roles, then show a few important foreground and background pairs in
an existing component or realistic screen context. Keep the swatches as
swatches. A row of buttons is not a color palette. Do not present a raw hue
ramp as if it were the product palette.

This follows the distinction between role-based tokens and theme values in
[Carbon Color](https://www.carbondesignsystem.com/building-blocks/foundations/color/overview)
and between primitive and semantic decisions in
[Spectrum design tokens](https://spectrum.adobe.com/page/design-tokens).
[Tailwind's complete color families](https://tailwindcss.com/docs/colors), with
steps from 50 through 950, can help compare a hue across lightness values. That
ramp is reference material, not an approved DeesseJS semantic palette. Check
the repository's actual dependency before reproducing values from a versioned
library.

**Worked example:** On the Colors page, pair the light and dark surface, text,
primary action, border, and focus swatches by role. Under them, show the same
short form in both modes with a label, input, primary action, and visible focus
state. The sample lets a reviewer judge the color relationships in use while
the swatches remain easy to compare.

### Spacing

Use the spacing guidance in `DESIGN.md`; do not replace it with another
system's scale. Show how distance expresses relationships in a real specimen:
space inside a control, between related items, and between separate sections.
Label those relationships in ordinary language and show the actual values.
A numbered scale by itself does not explain where spacing belongs.

[Atlassian's spacing guidance](https://atlassian.design/foundations/spacing/)
and [Spectrum spacing](https://spectrum.adobe.com/page/spacing/) both explain
spacing as a way to express proximity and structure, in addition to providing
scales.

**Worked example:** Use a small form with a label and field, a second related
field, and a distinct action section. Show the field's inner breathing room,
the tighter relationship between each label and its field, the gap between
related fields, and the wider break before the action section. A reviewer
should be able to see why each distance groups or separates content.

### Typography

Show hierarchy with readable, realistic content. Include a page or section
heading, body copy, a compact label, and supporting text where relevant. Let a
longer line wrap naturally. Identify each style by its audience-facing role,
and include family, size, weight, line height, and measure when known. Judge
the actual typeface rendering: if the design tool substitutes a fallback,
record that limitation in the handoff and do not claim the intended typography
was visually reviewed.

[Carbon type sets](https://www.carbondesignsystem.com/building-blocks/foundations/typography/type-sets)
show how product and expressive contexts can need different hierarchies.
[Atlassian typography](https://atlassian.design/foundations/typography)
connects text roles to family, size, and line height. Use these as prompts for
what to inspect, not as DeesseJS values.

**Worked example:** Show a realistic public page title, a short introduction,
one paragraph that wraps across several lines, and a small date or category
label. Then show the dashboard title and a compact row label with realistic
data. The difference should come from the reading and scanning jobs, not an
unexplained font change.

### Radii

Follow the current radius guidance in `DESIGN.md`. Compare a small number of
corner treatments on same-sized shapes so the geometry is easy to judge. Then
show the chosen treatment on familiar uses such as a control and a surface.
Keep full pills or circles as distinct geometry, not simply the next step in a
corner-rounding ladder. Avoid arbitrary rounding and keep the existing rule
for a coherent radius family in a view.

[Atlassian's radius guidance](https://atlassian.design/foundations/radius)
connects corner shapes with intended component uses. The useful lesson is to
compare geometry in context, not to adopt its tokens.

**Worked example:** Place equal-sized square, modest-corner, and fully rounded
silhouettes in a row. Below, show the selected modest corner on one control
and one surface at their real relative sizes. Do not imply that every use
should follow an increasing sequence of rounded values.

## Apply the foundations to two product contexts

Use the current journey and route guidance in the main skill. These are brief
composition checks, not templates to copy.

- **Public editorial or discovery page:** Use a real subject, title,
  introduction, and content excerpt. Make reading order and useful choices
  apparent, with enough width and spacing to sustain reading. Do not use a
  marketing-style card grid as a substitute for deciding the page hierarchy.
- **Authenticated dashboard:** Use the real workspace context, page title,
  primary action, and representative list or table content. Make the denser
  scanning order and repeated row relationships visible. Include filters,
  navigation, or empty and populated states only when they affect this
  composition.

The two contexts can have different composition and information density while
sharing the same semantic roles and light or dark mode behavior. Paper shows
the proposal. Storybook and the app remain the evidence for component states,
navigation, and shipped behavior.

## Review checklist

### Visual quality

- Can a visitor complete the intended journey from a real entry point through
  meaningful actions and destinations? Are missing routes, states, or proposed
  behavior called out instead of implied to exist?
- Does a full-page frame show the applicable shared shell and the whole route,
  including the footer where present? Is an unapproved shell clearly marked as
  a draft?
- Does the amount and variety of content support the decision? Are sample
  specimens distinct from actual shipped inventory, with long content, missing
  media, empty results, and multiple pages represented when relevant?
- Does a detail view contain the substance a visitor came to read or use, with
  real or clearly representative content and honest media and destination
  availability?
- Were linked Paper instances and relevant Storybook/source examples checked
  before assembly? Are component boundaries based on reuse and behavior, with
  limitations and unverified states recorded?
- At page fit, can a reviewer immediately see the hierarchy and the decision
  the page is meant to support?
- At 1x, can the labels and specimens be read without zooming? Are alignment,
  wrapping, and repeated relationships clear?
- Does whitespace group related material and give important content room, or
  does it leave a sparse poster with little evidence?
- Do representative specimens look like product content rather than controls
  added only to decorate a foundation board?
- Do both modes, relevant states, and realistic content remain legible and
  coherent?
- Are page titles and visual labels plain and factual, with no em dashes,
  developer provenance, code, paths, or implementation terminology?
- Are existing linked instances reused where they communicate real component
  behavior?

Reject a page that is orderly but incomplete or visually weak: for example, a
single item presented as a catalogue, a clean token list without hierarchy in
use, a spacious scale that hides grouping logic, a detail page replaced by a
generic feature summary, or a readable title above tiny or implausible
examples. Correct the missing journey, shell, content, or specimen and review
again before calling it ready.

### Accessibility requirements and review advice

Keep normative requirements distinct from design judgment. WCAG 2.2 Level AA
Success Criterion 1.4.3 requires at least 4.5:1 contrast for text, with at
least 3:1 for large text (18 point regular or 14 point bold). It defines
exceptions for incidental text, inactive controls, decoration, and logotypes.
Success Criterion 1.4.11 requires 3:1 against adjacent colors for visual
information needed to identify applicable controls and states, and for
applicable graphical objects. Success Criterion 1.4.1 says color must not be
the only visual means of conveying information. Read the criteria and their
exceptions in the normative
[WCAG 2.2 text](https://www.w3.org/TR/WCAG22/#contrast-minimum),
[Non-text Contrast](https://www.w3.org/TR/WCAG22/#non-text-contrast), and
[Use of Color](https://www.w3.org/TR/WCAG22/#use-of-color).

For DeesseJS design review, measure the actual foreground and background
pairs that will ship, including focus, border, and state indicators, in both
modes. Check transparency against the real surface it overlays. Use labels,
icons, patterns, or shape alongside color when color carries meaning. A Paper
screenshot or isolated swatch cannot establish WCAG conformance; verify the
actual values and rendered interface at the appropriate implementation stage.

Separately, use visual judgment to assess hierarchy, legibility, and focus at
normal viewing scale. A contrast number does not make a confusing composition
clear, and a polished screenshot does not establish keyboard access or
behavior. Check responsive content, focus order, and interactions in the app
when implementation and browser review are in scope.

## Handoff

Keep engineering evidence out of Paper. In the PR or technical handoff, state:

- Which decisions follow current DeesseJS policy and which are proposals.
- The visual decision and the user context it supports.
- Relevant foundation pages and primary references used.
- What was reviewed at page fit and 1x, and any font or rendering fallback.
- Which component behavior, responsive behavior, accessibility checks, or
  app states were confirmed in Storybook, source, or the running app.
- Any unresolved product or feasibility decision.

Do not claim that a design has shipped or meets an accessibility criterion
from a Paper artifact alone.
