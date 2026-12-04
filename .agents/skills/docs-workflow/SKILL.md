---
name: docs-workflow
description: Author or make an authorized, focused correction to DeesseJS product documentation in apps/docs. Do not use for information architecture maps, outlines, or independent review.
---

# DeesseJS documentation authoring

Use only after the [Documentation playbook](../deessejs-mode/playbooks/documentation.md) routes this request to authoring. For a new page, use its approved brief or outline. A narrow correction to a named page may start here directly without repeating site-wide information architecture.

Before editing, inspect the owning product source and current workspace guide. For CLI claims, inspect the command source and use the installed CLI's relevant `--help`. Record versions, what was exercised, observed results, and unverified branches. Keep claims within the authorized page scope.

Follow the [documentation reference](references/information-architecture.md) for editorial rules, local frontmatter/MDX conventions, page and navigation mechanics, and appropriate verification. Reuse existing components only when they help explain a task. Keep changes to `apps/docs/content/` and its necessary navigation metadata; do not make site layout, global header/CTA, component, application, or release-policy changes under this skill.

Report changed pages, evidence for product claims, links and navigation affected, checks actually run, and any unverified behavior. Independent task replay belongs to the Verify stage and must not be claimed from a build or lint result.
