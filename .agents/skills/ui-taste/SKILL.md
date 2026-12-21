---
name: ui-taste
description: Improve hierarchy and polish on a specific interface by comparing its real states with the existing design system and making bounded refinements.
license: Apache-2.0; see LICENSE and NOTICE
metadata:
  upstream: https://github.com/alfredisabug/skills/tree/5e68c4c31f94a4a05a64d1bb6206fdeeef722ce1/skills/engineering/ui-taste
---

# UI taste

This DeesseJS adaptation is informed by Uizze's `ui-taste` package, pinned to commit `5e68c4c31f94a4a05a64d1bb6206fdeeef722ce1`. It is a bounded web workflow for this repository, not a copy of the complete upstream package. The package's Apache-2.0 license and third-party notices are included here.

Use this skill when a requested UI change needs a hierarchy or polish pass. Read the actual page, shared component, tokens, nearby states, and matching foundation page. Follow `DESIGN.md`; do not treat a style preference as a product defect.

## Refine

1. Observe the current page and name at most three concrete issues. Separate visible defects from taste preferences.
2. Compare the target component with the relevant foundation pages. Check the same semantic colors, type roles, spacing rhythm, surface, and focus treatment.
3. Choose the smallest change that improves the requested task. Preserve existing behavior, content, identity, and all out-of-scope routes.
4. Check the real default and changed states, including keyboard focus and the relevant narrow layout. Avoid decorative changes that do not clarify the task.
5. Reinspect the changed states after implementation. Record what was actually observed and leave unavailable checks marked as unverified.

No paid Uizze MCP, account, new dependency, installer, or upstream helper script is required. Do not fetch optional assets or references. A missing preview is a verification gap, not evidence that the design passed.

## Example

When reviewing a button specimen, compare its default focus ring with the documented focus treatment and color foundation. When reviewing an interactive selector, compare its open and selected states with the surface and spacing foundations before changing layout.
