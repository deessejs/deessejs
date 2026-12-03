---
name: why
description: Recover why a DeesseJS behavior or design exists from commits, pull request discussions, RFCs, ADRs, issues, and other accessible project records. Cite evidence and separate recorded reasons from inference. Read-only.
---

# Why

Recover rationale from the decision record. Current code explains what happens, not necessarily why it was chosen. Keep historical claims tied to evidence.

## Investigation

1. Bound the feature, decision, or change being asked about. Read relevant commits and their messages, then inspect the originating and follow-up PRs, reviews, and issue discussion when accessible.
2. Search the DeesseJS Nuclino workspace for relevant RFCs, ADRs, technical designs, and conventions. Check linked source records when they affect the interpretation. Use GitHub tools or authenticated `gh` for repository history. Consult external official documentation only when it clarifies a version-dependent constraint or cited rationale.
3. Compare the recorded decision with current source. A later change may supersede the original reason. Do not mistake an implementation detail, passing test, or current workaround for a documented design rationale.
4. Cite commit hashes, PR/issue links, Nuclino items, and source paths near the claims they support. Label direct statements as recorded rationale and conclusions drawn across evidence as inference.
5. State plainly when the reason is not recorded in the sources checked, or when a source is inaccessible. Do not invent intent or claim a comprehensive search from a partial trail.

## Answer

Summarize the decision, the recorded problem and tradeoffs, what changed later, and what remains uncertain. Keep confidence language proportional to the evidence. This skill is read-only.
