---
name: maintain-formal-verification-skill
description: Keep an existing DeesseJS formal or model-based verification aligned with code and its stated property, bounds, and assumptions.
---

# Maintain a formal verification

Read the verification artifact and compare its property, modeled transitions, bounds, assumptions, and tool invocation with current implementation. Check that the proof still detects a broken variant when practical. Do not relax the property to preserve green status. Report stale assumptions, missing code paths, tool/version limitations, and whether the result is bounded. Keep changes in the verification artifact unless product implementation was separately requested; do not install heavy tools without authorization.
