---
name: web-design-guidelines
description: Verify a completed web UI change for accessible names, keyboard operation, focus, state feedback, responsive layout, and theme behavior.
metadata:
  author: DeesseJS
  upstream: https://github.com/vercel-labs/agent-skills/tree/5a37a6329fbad3666c3207392a6a7c0110e92efb/skills/web-design-guidelines
  rules_source: https://github.com/vercel-labs/web-interface-guidelines/blob/434b7f91364665f2f733b310ec54809bf8f37937/command.md
---

# Web design guidelines

This is a Deesse-authored verification procedure. The pinned `vercel-labs/agent-skills` tree contains no `LICENSE` file, so this repository does not vendor or copy that skill or its referenced rule text. The links above record the exact revisions. Do not fetch the remote rule file as part of this procedure.

Use this pass after a requested web UI change when browser evidence or accessibility behavior matters. Read the changed source and its tests, then verify only the affected user path and states.

## Verify the changed interface

- Confirm the page and control use meaningful headings, landmarks, labels, accessible names, and descriptions.
- Operate the affected control with the keyboard. Check logical tab order, visible focus, open and close behavior, and focus return where applicable.
- Check that selected, invalid, disabled, and feedback states are conveyed with text and semantics, not color alone.
- Inspect the changed layout at the requested desktop and mobile widths, and in the requested theme. Check for clipped content and horizontal overflow.
- Report observed behavior separately from source-level expectations. Include the exact tested route, viewport, state, and evidence. Mark inaccessible or unrun checks as blocked; do not claim a general conformance pass from a focused review.

This procedure supplements `DESIGN.md` and the owning workspace guide. It does not impose a site-wide redesign or blanket checklist on unrelated pages.
