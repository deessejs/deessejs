# Investigation

Investigation requests are read-only. Produce a cited explanation or evidence-backed options and tradeoffs, then stop before editing. If the user also asks for implementation, finish the understanding portion and hand off to the repository's implementation workflow. Do not treat an investigation as authorization to change files, create issues, or post comments.

## Choose the investigation

- Route questions about current behavior, ownership, runtime flow, or where a capability lives to [how](../../how/SKILL.md).
- Route questions about design motivation, a regression, or a historical decision to [why](../../why/SKILL.md).
- Route requests to explain a subsystem in plain language to [teach](../../teach/SKILL.md). It uses `how` and `why` only as needed and combines their findings without repeating their searches.
- Route requests to reconstruct recent work, decisions, or a resume point to [recall](../../recall/SKILL.md).
- For a mixed question, combine only the relevant modes. A decision question needs a `how` account of current constraints and a `why` account of prior rationale before comparing options.

Use the conversation to infer the user's existing context. If the scope is ambiguous, state a bounded interpretation and proceed when useful. Ask only when the ambiguity changes what evidence to inspect or would make the answer misleading.

## Gather and report evidence

1. Start with repository `AGENTS.md` and `WORKSPACES.md`; then read the owning workspace guide when one applies. Treat current source and configuration as evidence of current behavior.
2. Follow the relevant entry points, callers, consumers, contracts, and tests far enough to explain the flow. Use CodeGraph early for nontrivial code navigation when available. If it is unavailable or unindexed, say so and use direct repository search and file reads.
3. For rationale and recent-work questions, inspect relevant git history and task-provided or currently accessible project context when it materially informs the answer. Use GitHub tools or authenticated `gh` for relevant PR and issue history. Check official documentation when a version-sensitive external fact affects the answer. Repository guidance must remain usable without any hosted knowledge service.
4. Cite claims with repository paths and line numbers when available, commit hashes, PR or issue links, Nuclino item links, or official documentation links. Separate observed facts, recorded rationale, and inference. Do not imply that a source was checked if it was inaccessible.
5. State missing evidence and uncertainty. If rationale is not recorded in sources checked, say that. A code comment or current implementation may explain a constraint, but does not prove the historical reason for it.
6. Match the shape of the answer to the question. Explain behavior with entry points, control/data flow, boundaries, relevant tests, edge cases, and a useful mental model. For alternatives, give evidence-backed options and tradeoffs. Keep summaries concise and make deeper evidence easy to follow.

## Read-only boundary

Do not edit source, docs, skills, tests, configuration, or project records during this playbook. Do not run commands that alter state. Reading git history, searching sources, and using read-only tools are allowed. Stop when the explanation or recommendation is ready for the user.
