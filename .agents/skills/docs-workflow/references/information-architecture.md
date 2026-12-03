# Information architecture worksheet

Use this as shared reference material for documentation planning, authoring, and review, not as an approved site taxonomy or a proposed change to the live sidebar. The [Documentation playbook](../../deessejs-mode/playbooks/documentation.md) selects the stage and stop point. Keep evidence and decisions in the task or PR. Recheck the sources whenever the product or docs configuration changes.

## Inventory and coverage decisions

Start from readers and their tasks. Inspect current pages, shipped product surfaces, contracts, CLI help, supported integrations, and questions from users or support when available. For each candidate, record:

| Surface or task family | Reader and common entry task | Evidence | Coverage decision | Why, links, and open questions |
| --- | --- | --- | --- | --- |
| Name the product surface and task family, not a package folder | Who needs to do what first? | Source path, public contract, user evidence, tested behavior, or authoritative upstream page | Full section, standalone page, short orientation with authoritative links, or no local doc | Why this depth helps readers; what evidence could change the decision |

Use these thresholds as questions, not a page-count quota:

- **Full section:** several related, recurring or consequential reader tasks need their own entry path and coherent sidebar context. For a substantial section, add an overview or getting-started path, task guides, concepts, and reference only where each serves a distinct need.
- **Standalone page:** one bounded task, concept, integration, or lookup has a clear audience and outcome. Link it from the relevant entry page and neighboring pages.
- **Short orientation plus authoritative links:** readers need DeesseJS-specific context to choose or connect an upstream tool, but upstream docs own the full instructions or reference.
- **No local doc:** the feature is not shipped or supported, there is no verified reader task, the source of truth is elsewhere with no useful DeesseJS-specific guidance, or the coverage would be redundant and rarely used. Record the evidence and revisit when the surface changes.

Do not split a surface just because it has multiple packages. Do not combine unrelated tasks just because one package owns them. Name and nest categories for comparable reader needs and discoverability.

## Illustrative decisions from this repository

These are examples for applying the worksheet. They do not approve a taxonomy or edit `apps/docs/content/docs/meta.json`.

| Candidate | Current evidence and likely reader task | Illustrative coverage choice |
| --- | --- | --- |
| CLI | The docs contain introduction, authentication, commands, blocks, community templates, and template authoring pages. Readers need to install, browse, scaffold, authenticate, or look up a command. | A full CLI section is supported by several distinct tasks and exists in the current sidebar. Keep each page's promise distinct and verify command details against current source and `--help`. |
| Projects | `projects-github-import.mdx` documents one task for developers importing an existing GitHub project. | Keep one focused guide for that task. Grow a section only if evidence shows multiple independent project tasks. A one-page group is a navigation choice to review, not an instruction to create more pages. |
| MCP | `integrations/chatgpt-mcp.mdx` documents connecting ChatGPT to the remote template catalog MCP endpoint. | One focused integration guide is warranted by the concrete task. A separate top-level section needs more recurring integration tasks. Check that the existing page has an intended navigation or in-page path; its source file alone does not prove discoverability. |
| Framework | `apps/deesse/package.json` identifies the published `deesse` package as the server framework and typed React client, with core, React, Next.js, and plugin exports. | First inventory the public user's setup and integration tasks. A short DeesseJS orientation with links to the package's authoritative material is enough if only one task is supported. A full framework section is justified if several real tasks need maintained local guidance. |
| Plugins | The `deesse` package exports blog and admin plugin entry points. That proves a public surface, but not how many readers need separate instructions. | Start with a link or one focused guide under the verified framework context. Add a separate plugin category only if plugins form a distinct, recurring reader task family. Do not assume one category per export. |
| Desktop | The current root workspace map and docs pages show no DeesseJS desktop app or desktop guide. | No local doc until a shipped, supported desktop surface and a concrete reader task are verified. |

The current docs navigation in `apps/docs/content/docs/meta.json` uses Introduction, CLI, and Projects section separators. This table is an IA exercise, not a recommendation to copy or reorganize those groups. For example, the current root `pages` list is explicit and does not include `integrations/chatgpt-mcp`; check actual page-tree and inbound-link reachability before calling it intentionally hidden or an orphan.

## Page naming and outline example

Keep the title, navigation category, and URL slug as separate decisions:

- Use a title that says what a guide helps the reader do, or precisely names a concept or reference scope.
- Use a short category label for a set of comparable reader tasks. In this docs app, a page's frontmatter `title` also supplies its page-tree label. Folder titles and ordering belong in `meta.json`. The current app does not configure a separate per-page navigation title, so do not write an unsupported `navTitle` field.
- Treat the file path as the stable URL slug. Prefer a task name over an implementation name, and check links before changing a path.
- Never put inline code or backticks in a title or heading. Keep literal commands and identifiers in the body.

| Review | Weak example | Stronger example |
| --- | --- | --- |
| Title | `title: Quick Start Guide` | `title: Scaffold a project` |
| Filename | `commands.mdx` for a task page | `scaffold-a-project.mdx` |
| Outline | `Introduction`, `Details`, `Options`, `Examples` with no promised result | `Before you begin`, `Choose a template`, `Create and launch the project`, `Recognize success`, `Next steps` |

Before writing paragraphs, check that the outline has one page title, logical H2/H3 levels, a scannable TOC, and a useful reading order. Show prerequisites before steps. Put required actions and their expected result before optional detail. Put a small task example in body prose, and link to a full reference instead of copying it. Keep in-page headings specific and free of inline code. A reviewer can check the title and every heading for the backtick character; this is a manual review rule, not a new lint rule.

## Navigation layers and Fumadocs behavior

Do not use these controls interchangeably:

| Layer | Job |
| --- | --- |
| Global header or CTA | Site-wide destinations or conversion actions. A header or CTA design decision is product and interface work, not an editorial category decision. |
| Sidebar category | Groups pages that serve comparable reader tasks in one content context. |
| Sidebar context switcher | Changes between distinct page-tree contexts, such as parallel versions or separate documentation surfaces. |
| In-page TOC | Shows the heading structure of the current page and links to its anchors. |

### Verified local setup

On the PR's current base, `pnpm-lock.yaml` resolves `fumadocs-core` and `fumadocs-ui` to `16.15.12`, and `fumadocs-mdx` to `15.4.3`. `apps/docs/source.config.ts` uses Fumadocs `pageSchema` and `metaSchema`; `apps/docs/src/lib/source.ts` builds the source; `apps/docs/src/app/docs/layout.tsx` passes `source.getPageTree()` to `DocsLayout`; the page renderer passes the generated TOC to `DocsPage`. The root `meta.json` orders pages with section separators and has no root folder. This is a single sidebar tree, not an active context switcher.

The Fumadocs `16.15.12` docs source confirms that a folder `meta.json` with `root: true` creates a root folder rendered as Layout Tabs by Fumadocs UI. A string root value defines a root type. Root folders of the same type under the same parent scope are interchangeable. The sidebar shows the opened root's content; other roots are hidden from the sidebar and other navigation. Switching projects the current relative path into the target root, or uses its index page when no matching page exists. Nested root contexts can expose more than one selector. See the [version-pinned page conventions](https://github.com/fuma-nama/fumadocs/blob/77929e752e2f22fcdd0c3adb7f8736e8bda101ea/apps/docs/content/docs/headless/page-conventions.mdx), [Docs Layout](https://github.com/fuma-nama/fumadocs/blob/77929e752e2f22fcdd0c3adb7f8736e8bda101ea/apps/docs/content/docs/ui/layouts/docs.mdx), and [Page Tree](https://github.com/fuma-nama/fumadocs/blob/77929e752e2f22fcdd0c3adb7f8736e8bda101ea/apps/docs/content/docs/headless/page-tree.mdx).

Use a Root Folder only when readers benefit from switching between distinct content contexts and the parallel trees have meaningful correspondence. Do not use it just to make category labels look like tabs. Before proposing the feature again, recheck the lockfile and current layout configuration.

Fumadocs navigation limits relevant to review:

- If `meta.json` specifies `pages`, items are excluded unless listed. Check each intended page and folder, including nested metadata.
- A URL must not appear more than once in the page tree. Page-tree data is sent to the client and is also used for sidebar and breadcrumb navigation, so keep it small and non-sensitive.
- A page's slugs come from its file path. Folder placement can change slugs unless a route group is used. Treat path changes as URL changes and check inbound links.
- Verify a root switch on a matching destination and on a missing-page fallback. Test focus, keyboard selection, current-page announcement, small screens, and return navigation in the rendered site.

## Primary examples to learn from

Use these as examples of organization, not as DeesseJS page taxonomy:

- Vercel's [Functions quickstart](https://vercel.com/docs/functions/quickstart) keeps one task focused: prerequisites, create a function, then next-step links to the API reference, streaming, runtimes, and configuration.
- React's [Quick Start](https://react.dev/learn) introduces a learning path and leads into task-oriented learning chapters and a separate API reference.
- Next.js [Getting Started](https://nextjs.org/docs/app/getting-started) organizes the App Router first-use path into setup and implementation topics. Use it as a framework-doc example where relevant, not a blueprint for DeesseJS categories.
- The installed-version [Fumadocs navigation and page conventions](https://github.com/fuma-nama/fumadocs/tree/77929e752e2f22fcdd0c3adb7f8736e8bda101ea/apps/docs/content/docs) explain file slugs, metadata, ordering, page trees, and context switching. Prefer these over assumptions based on newer docs.

## Independent documentation verification

The Verify stage is an independent reader check, not an author self-review or a CI substitute. Give the reviewer the page and its stated starting point, but do not coach them through the intended result. For a guide, have them replay the task from that state. For reference, ask a concrete lookup and compare the answer with the cited current source. Record where they started, what they did or searched, the observed result, ambiguities, and evidence. If access or setup prevents a replay, mark it inconclusive and state why.

Scale mechanical checks to the edited scope: inspect frontmatter and MDX, resolve links and anchors, confirm sidebar and breadcrumb reachability and search discovery when affected, then use relevant docs lint, typecheck, Vale, or build checks as warranted. Navigation or page-tree changes also need rendered mobile and keyboard checks. These checks do not prove that the reader's task or lookup succeeds. Apply review findings only when the user authorized fixes.

## Repository source map

Recheck the [docs workspace guide](../../../../apps/docs/AGENTS.md), current [docs page tree](../../../../apps/docs/content/docs/meta.json), [MDX schema](../../../../apps/docs/source.config.ts), [content directory](../../../../apps/docs/content/docs/), [source loader](../../../../apps/docs/src/lib/source.ts), [page renderer](../../../../apps/docs/src/app/docs/), and [sidebar layout](../../../../apps/docs/src/app/docs/layout.tsx). For CLI content, use the [CLI workspace guide](../../../../apps/cli/AGENTS.md), current command source, installed package version, and real `--help` output. The code and installed configuration establish current behavior; this worksheet's repository examples are evidence prompts, not permanent facts.
