---
name: maintain-verification-skill
description: Maintain DeesseJS verification guidance and the user-flow feature map against source and supported local workflows. Use for verification-map maintenance.
---

# Maintain verification guidance

Inspect every feature entry against current code and Local App Agent's documented ways to drive it. Compare recent product changes to the map to identify missing journeys. Do not claim live coverage from source review.

When a full live pass is safe and requested or due, run every mapped journey serially in one isolated local instance using Local App Agent as the sole setup and cleanup authority. If setup is unsafe or fails, stop and mark affected journeys unverified. Do not run journeys concurrently or use shared state.

Classify findings as:

- **Documentation drift:** instructions or map no longer match current behavior.
- **Harness gap:** product path exists but local documented tooling cannot safely exercise it.
- **Product regression:** observed behavior violates the expected product contract. Report separately with evidence; do not change product code under this maintenance skill.

Maintenance edits are limited to this skill, `verify-deessejs` feature map, and narrowly scoped verification helpers. Product changes require a separate implementation request. Run targeted review for changed product areas during PR work. Plan a complete map review quarterly or before a release, whichever comes first; do not impose daily local-app startup.
