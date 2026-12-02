---
name: deessejs-mode
description: Route DeesseJS codebase understanding requests, such as explaining behavior, recovering design rationale, teaching a subsystem, or catching up on recent work, through the read-only Investigation playbook. Use before changing code when the user asks to understand or investigate.
---

# DeesseJS mode

Use this skill as the entry point for understanding work in this repository. It selects a focused investigation and returns evidence, not code changes. Read [the Investigation playbook](playbooks/investigation.md) for the workflow. That playbook can route to the focused [how](../how/SKILL.md), [why](../why/SKILL.md), [teach](../teach/SKILL.md), and [recall](../recall/SKILL.md) skills.

Keep this entry point extensible: future engineering playbooks may be added when requested. Do not invent or route to unrelated workflows here.

This structure adapts the [Cursor PStack investigation pattern](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/playbooks/investigation.md) to repository-local Codex skills and available project sources. It does not depend on Cursor transcript paths, slash-command invocation, or Cursor-only agent capabilities.
