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

Reject a page that is orderly but visually weak: for example, a clean token
list without hierarchy in use, a spacious scale that hides grouping logic, or
a readable title above tiny or implausible examples. Correct the specimen and
review again.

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
