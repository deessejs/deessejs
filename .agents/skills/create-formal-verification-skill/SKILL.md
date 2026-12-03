---
name: create-formal-verification-skill
description: Design a focused formal or model-based verification for a high-impact DeesseJS property when requested or warranted by races, retries, state machines, provisioning, or authorization.
---

# Create a formal verification

Select one precise property and state its safety/liveness meaning, affected code, assumptions, bounds, tool and version, and exact invocation. Prefer existing repository tools. Do not install a heavy tool or modify product code without user authorization.

Model only the relevant transitions and inputs. Keep the property tied to actual code contracts. Where practical, demonstrate sensitivity by running a deliberately broken model or isolated mutation and showing that the property fails. Never weaken the property merely to obtain a passing result. Separate a product defect from a modeling or harness error. Report unmodeled behavior and bounds explicitly; a bounded proof is not a universal proof.
