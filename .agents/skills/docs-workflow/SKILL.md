---
name: docs-workflow
description: Plan, write, or review DeesseJS product documentation in apps/docs. Use when a task creates or changes user-facing documentation pages, examples, or their navigation. Do not use for site redesign or application behavior changes.
---

# DeesseJS documentation workflow

Use this workflow for user-facing pages in `apps/docs`. The repository guides and current code are authoritative for local behavior and conventions. This skill describes the editorial process; it does not replace those sources.

## 1. Define the page promise

Before drafting, state:

- **Reader:** who is doing the task or looking up the information?
- **Starting state:** what do they already have, know, or have installed?
- **Observable outcome:** what can they do, see, or confidently identify when finished?

If the page cannot make a concrete promise, clarify its purpose before writing. Keep the scope to that promise.

## 2. Establish evidence

Inspect the current product source and the owning workspace guide. For CLI instructions, inspect the command implementation and run the relevant installed CLI `--help`; do not infer flags or syntax from older prose. For other claims, follow the code path or contract that owns the behavior.

Record the product and CLI versions used, the exact commands or flow actually exercised, the observed result, and any unverified branches. Separate verified behavior from assumptions and version-dependent claims. Link to stable source or official references when readers need them. Do not present an unverified claim as a tested result.

## 3. Choose a page shape

Pick the smallest page type that fits the promise:

- **Getting started:** a new reader completes one short path and recognizes success.
- **Focused guide or tutorial:** a reader completes a named task, with prerequisites, ordered steps, expected results, and recovery pointers where useful.
- **Reference:** a reader finds a command, option, contract, or behavior quickly. Organize by lookup terms and state version scope.

Avoid mixing a tutorial with an exhaustive reference. Link to a neighboring page when that keeps either page focused.

Use this outline as a starting point, omitting sections that do not help the reader:

```md
---
title: <task or lookup name>
description: <reader outcome or reference scope>
---

## Before you begin

<Starting state and prerequisites, if needed>

## <Task or lookup section>

<Runnable steps or findable facts, including the expected result>

## Troubleshooting or related topics

<Only if it helps complete the promise>
```

Match the local page's frontmatter and MDX syntax. In the current docs app, pages live under `apps/docs/content/docs/`, and its `meta.json` controls sidebar order. Inspect the docs source and search route to understand how content is loaded and indexed. Check that internal links, generated heading anchors, search terms, and navigation entries still resolve after edits. Consult the current [Fumadocs MDX documentation](https://www.fumadocs.dev/docs/mdx) for framework behavior; follow the repository's installed versions and local configuration where they differ.

## 4. Keep editorial and interface decisions distinct

Write page structure and wording here. Site header, CTA, layout, and component design belong to product and design work, not editorial policy. Reuse the components already available to MDX. Use `Steps` for a real ordered procedure, `Tabs` for equivalent alternatives, and callouts only for information that needs emphasis. Plain headings, lists, and code blocks are often clearer. Do not add components or redesign the site to make a page feel more polished.

## 5. Verify the reader's task

After the draft, ask a fresh reviewer to replay the documented task from its stated starting state, or to use the reference to answer a concrete lookup question. The reviewer should report where they started, what they did or searched, the observed result, and any ambiguity. A docs lint or build proves compilation, not that the page fulfills its promise.

Scale checks to the change:

- For content-only changes, check local MDX/frontmatter conventions, internal links and anchors, sidebar metadata, and search discoverability. Run the relevant docs lint/typecheck and Vale checks when available; run the docs build when its scope or risk warrants it.
- For navigation or UI changes, also verify the rendered path at mobile widths and with keyboard navigation. Include the relevant build and type checks.
- Report checks run, checks skipped, reviewer replay, versions, and remaining unverified behavior. Do not claim a browser or task was tested when it was not.

## Optional synthetic pilot

Use this outline to rehearse the workflow without changing real pages: a new reader chooses a current public template, scaffolds it from an empty directory, launches it, and recognizes a successful result. Authentication is an optional branch only when the chosen task needs it. The outline is a process fixture, not an instruction to create or execute pilot documentation.

## Local sources

- [Docs workspace guide](../../../apps/docs/AGENTS.md)
- [Docs content and sidebar](../../../apps/docs/content/docs/)
- [Docs app MDX configuration](../../../apps/docs/source.config.ts)
- [Docs loader and search route](../../../apps/docs/src/lib/source.ts)
- [CLI source and help conventions](../../../apps/cli/AGENTS.md)
