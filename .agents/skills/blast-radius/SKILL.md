---
name: blast-radius
description: Trace indirect effects of a DeesseJS change across real callers, data, contracts, and security boundaries when the change has broad or high-impact reach.
---

# Assess blast radius

Use for cross-workspace changes, shared contracts, migrations, authorization, security-sensitive changes, or an explicit impact review. Skip for a contained change with no meaningful indirect path.

Trace actual imports, callers, runtime composition, persistence, and relevant tests from changed code. State affected and unaffected surfaces with source evidence. For security claims, identify and inspect the enforcing code and run a focused executable check when safe and available. Otherwise mark the claim unproven. Separate demonstrated effects from plausible risks and unknowns. This is not a generic checklist and does not replace product-flow verification or a PR review.
