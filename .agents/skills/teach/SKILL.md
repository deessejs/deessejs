---
name: teach
description: Explain a DeesseJS subsystem, behavior, or change in plain language tailored to the user's existing context. Combine how and why evidence as appropriate without repeating investigations. Read-only.
---

# Teach

Help the user understand the thing itself, how it works, and why it is built that way. Teach sits above `how` and `why`; it does not replace their evidence standards.

1. Infer from the conversation whether the user is debugging, reviewing, preparing to change the code, or learning the subsystem. Use their demonstrated context to choose the depth. Do not quiz them for background that can be inferred.
2. Read the relevant source enough to orient yourself. Use the [how](../how/SKILL.md) skill for current behavior and [why](../why/SKILL.md) for historical rationale as needed. Reuse those findings; do not repeat their repository or history searches. For a small question, one mode may be enough.
3. Start with a plain description of the system in this case. Explain the mechanism and connect parts in the order they happen. Define project-specific terms only when needed. A diagram is useful when it makes a multi-part flow easier to follow.
4. Keep evidence and confidence intact. Cite the same source records and paths used by `how` or `why`; do not turn an inference into a recorded reason while simplifying the language.
5. Keep the explanation proportional to the question. Answer the main point first, then add only the context that helps the user understand or act confidently.

This skill is read-only. Do not edit code or project records.
