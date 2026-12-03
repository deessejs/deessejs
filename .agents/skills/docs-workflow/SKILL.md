---
name: docs-workflow
description: Plan, write, or review DeesseJS product documentation in apps/docs. Use when a task creates or changes user-facing documentation pages, examples, or their navigation. Do not use for site redesign or application behavior changes.
---

# DeesseJS documentation workflow

Use this workflow for user-facing pages in `apps/docs`. The repository guides and current code own local behavior and conventions. This skill sets the editorial process; it does not replace those sources.

## Workflow

### 1. Define the page promise and evidence

State the reader, their starting state, and the observable result. Identify the product surface and task. If the task is unclear, make a bounded assumption or clarify before drafting.

Inspect the current product source and owning workspace guide. For CLI instructions, inspect the command source and run the installed CLI's relevant `--help`. Record product and CLI versions, commands or flows actually exercised, observed results, and unverified branches. Separate verified behavior from assumptions and version-dependent claims. Do not present an unverified claim as a tested result.

### 2. Survey the information architecture before drafting

Inventory current documented surfaces and reader tasks before naming categories or creating pages. Use repository sources, user evidence, support or issue history when available, current documentation, and authoritative upstream references. Treat candidate areas as questions to investigate, not an approved taxonomy. Map reader needs and common entry tasks, not the code tree by default.

For every surface, record its users, common entry task, evidence, coverage decision, and rationale. Decide whether it needs a full section, a standalone page, a brief orientation with links to the authoritative source, or no local documentation. Avoid duplicating an upstream reference or creating pages for rare tasks with no clear reader benefit. See the [IA worksheet and illustrative decisions](references/information-architecture.md).

For a substantial area, consider an overview or getting-started path, task-focused guides, concepts that explain a shared mental model, and focused reference pages. Add each only when evidence shows readers need it. Keep one task or lookup promise per page. Do not create a full taxonomy to make a site look complete.

### 3. Name the page and approve its outline

Decide these separately:

- **Page title:** a plain-language task outcome for a guide, or the precise concept or API scope for a concept or reference page. In the current docs app, frontmatter `title` also supplies the page title used in navigation. Keep it short enough for both contexts.
- **Navigation label:** name the category or folder by the reader task family. The current docs app uses `meta.json` for folder titles, page order, and section separators; it has no configured separate per-page navigation title. Do not invent a `navTitle` field. If a distinct page label is needed, verify the local schema and page-tree configuration first.
- **Slug:** use a stable, readable filename for the route. The filename contributes to the URL, so keep it stable and check inbound links before moving or renaming a page.

Never put inline code or backticks in a page title or heading. Keep literal commands, flags, package names, and API identifiers in nearby body copy, tables, or examples. Before prose, review the proposed title and every heading for backticks, one page title, a logical H2/H3 hierarchy, a scannable table of contents, and progressive disclosure. The outline should match the page type:

- **Getting started or tutorial:** prerequisites, a short path, visible result, then a few next steps.
- **Guide:** the named task, necessary prerequisites, ordered actions, expected result, recovery or troubleshooting when needed, and related reference links.
- **Concept:** the mental model, boundaries, and links to the tasks or references that use it.
- **Reference:** stable facts organized for lookup, with version scope and examples where they remove ambiguity.

### 4. Draft from local conventions

Use one MDX file per page under `apps/docs/content/docs/`. Match the local frontmatter and MDX syntax. The frontmatter title is the page title, so start body sections at `##` rather than repeating an H1.

Open with one or two sentences that state the page's purpose and what its intended reader can do or find. For a guide, name prerequisites near the top when they affect the task. For a reference, state its scope and version when behavior varies.

```md
---
title: <task outcome or precise topic>
description: <reader result or reference scope>
---

## Before you begin

<Prerequisites, if needed>

## <Task, concept, or lookup section>

<Steps and expected result, explanation, or reference facts>

## Next steps

<A few useful onward links>
```

Use this as a prompt, not a required page template. Omit sections that do not help the reader. Consult the current [Fumadocs MDX docs](https://www.fumadocs.dev/docs/mdx) and the version-specific references linked from the [IA worksheet](references/information-architecture.md); follow installed versions and local configuration where they differ.

### 5. Check navigation and keep interface scope separate

An overview or entry page states who the area is for, what it helps them do, and a few intentional next steps. Link each page from the appropriate sidebar or a relevant entry or related page. Do not leave an orphan page. Link to authoritative references at the point where they help; do not copy their full content.

Order pages by reader journey and comparable tasks. Verify sidebar order, folder labels, page-tree context, breadcrumbs, in-page anchors, and search discovery against the actual source and rendered result. A `meta.json` with an explicit `pages` list may omit items not listed, so verify intended page reachability rather than assuming every MDX file is in the sidebar.

Keep four interface layers distinct: the global header and CTA serve the whole site; sidebar categories group pages; a sidebar context or section switcher changes which page tree is shown; the in-page table of contents points within the current page. They solve different navigation needs. Root Folders and Layout Tabs are optional tools for genuinely separate contexts, such as parallel documentation versions. Do not add a context switcher for ordinary categories. Check the installed Fumadocs version and local `DocsLayout` before recommending one. When navigation or page-tree context changes, test destinations and fallback behavior, mobile use, and keyboard navigation. Do not redesign the header, CTA, or layout as part of editorial guidance.

Reuse MDX components already registered by the docs app. Use `Steps` for an actual ordered procedure, `Tabs` for equivalent alternatives, and callouts only for information that needs emphasis. Plain headings, lists, and code blocks are often clearer. Do not add components to decorate a page.

### 6. Verify the reader's task

Ask a fresh reviewer to replay the documented task from its stated starting state, or answer a concrete question from a reference page. The reviewer reports where they started, what they did or searched, the observed result, and any ambiguity. A docs lint or build proves compilation, not that the page fulfills its promise.

Scale checks to the change:

- For content-only changes, check frontmatter and MDX conventions, title and heading rules, links and anchors, sidebar metadata, breadcrumbs, search discovery, and orphan-page paths. Run relevant docs lint/typecheck and Vale checks when available. Run the docs build when its scope or risk warrants it.
- For navigation or page-tree changes, also verify the rendered path at mobile widths and with keyboard navigation. For a context switcher, test a destination with a corresponding page and one that must fall back to its context index.
- Report checks run and skipped, reviewer replay, versions, and remaining uncertainty. Do not claim a browser or task was tested when it was not.

## Review checklist

- [ ] Each proposed surface and page has a reader, entry task, evidence, and a justified coverage decision.
- [ ] Categories group comparable reader tasks and are discoverable without mirroring code organization by default.
- [ ] Each page has a stable, reader-facing title and slug, and a checked outline before prose.
- [ ] No page title or heading contains inline code or backticks.
- [ ] Entry pages offer a few deliberate next steps, and every page has a clear route from navigation or relevant pages.
- [ ] Sidebar category, context switcher, global header or CTA, and in-page TOC are used for their distinct jobs.
- [ ] A fresh reviewer replayed the task or verified the lookup, and checks and uncertainty are reported.

## Optional synthetic pilot

Use this outline only to rehearse the process: a new reader chooses a current public template, scaffolds it from an empty directory, launches it, and recognizes a successful result. Authentication is an optional branch only when the chosen task needs it. This is a process fixture, not an instruction to create or execute pilot documentation.

## Local sources

- [Docs workspace guide](../../../apps/docs/AGENTS.md)
- [Current docs page tree](../../../apps/docs/content/docs/meta.json)
- [Docs content directory](../../../apps/docs/content/docs/)
- [Docs MDX schema](../../../apps/docs/source.config.ts)
- [Docs loader](../../../apps/docs/src/lib/source.ts)
- [Docs page renderer](../../../apps/docs/src/app/docs/)
- [Docs sidebar layout](../../../apps/docs/src/app/docs/layout.tsx)
- [CLI source and help conventions](../../../apps/cli/AGENTS.md)
