---
name: storybook-docs-variants
description: Keep requested component variants visible and usable on the component's Storybook Docs page, not only in Canvas.
---

# Storybook Docs variants

Use this skill when adding or auditing requested component variants in `apps/storybook`.

## Required coverage

- A requested variant belongs on its component's Docs page as well as being available as a Canvas story.
- Audit every component CSF file in `apps/storybook/stories/components/` for the intended existing variants. Do not count a separate Canvas entry, another component's page, or a handwritten duplicate as Docs coverage. An `autodocs` tag alone is not proof that a curated variant set is presented clearly on the Docs page.
- Keep interaction in the story itself. For example, loading should be triggered by activating its button, and a tooltip should work on pointer hover and keyboard focus.
- Reuse the CSF story as the source of the Docs example. Do not copy the same React example into MDX, hand-render a second preview, or add a custom Docs framework when Storybook's built-in Doc Blocks cover the need.
- Preserve the existing component Docs layout and copy. Add no new Docs sections unless the request calls for them.

## Implement in this repository

- Put primitive stories in `apps/storybook/stories/components/<component>.stories.tsx`.
- Keep `tags: ["autodocs"]` on a component meta when its generated page clearly presents the requested examples.
- When a request calls for a curated Docs layout, add `<component>.docs.mdx` beside the CSF file. Attach it with `<Meta of={ComponentStories} />` and render the existing named exports with `<Canvas of={ComponentStories.StoryName} />` under clear headings. Change that CSF meta to `tags: ["!autodocs"]` so the attached page replaces the generated page instead of competing with it. Keep the CSF stories available in Canvas.
- Add or update named `StoryObj` exports and compose the production component primitives. Keep Storybook-only presentation in this app; do not modify production components just to support a specimen.
- Give each export a clear story name, and group closely related visual choices in one story only when that makes the requested variants easy to compare. Keep meaningful interactions operable rather than showing a static loading or tooltip state.
- Follow the existing `Mode` toolbar and design tokens. Avoid forcing one Docs example into dark mode if it makes the component Docs page inconsistent.

## Proof to supply

- List the component Docs pages reviewed and the requested variants visible on each page. For an audit, record any missing intended variants and whether they were added.
- Inspect the rendered Docs page, not only the Canvas entry or source. Confirm each requested variant appears in its labeled Docs section and that its controls/interactions work.
- For interactive stories, exercise the interaction: activate loading and wait for recovery; open tooltips with pointer and keyboard focus. Include dark-mode evidence for the changed pages when visual review is requested.
- Link screenshots or captures of the rendered Docs page for requested high-salience examples, including Button and Avatar where applicable. If a ready preview or browser is unavailable, state that rendered visual evidence is unverified. Do not treat source inspection or CI as a substitute for browser evidence.
- Report the exact commit SHA, CI state for that SHA, changed Docs pages, rule location, and checks not run. Never claim a visual or interaction check that was not performed.

## Keep stories off the product API

- Storybook previews and stories must never send real API or auth traffic. Shared rendering components (footer, header, template grid and similar) receive data and callbacks through props or slots. Only the product wrapper or page calls the real API.
- Give each story fixture data and a local fake callback that resolves without a request.
- The guard scope is the Storybook-rendered graph only: `apps/storybook/.storybook/` and `apps/storybook/stories/`. It is not a whole-repo lint. Run `pnpm --filter @workspace/storybook test:guard` after changing a story, a preview or a shared component it renders. The full rules, the forbidden list and the coverage limits are in `apps/storybook/AGENTS.md`.
