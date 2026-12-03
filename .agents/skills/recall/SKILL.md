---
name: recall
description: Reconstruct recent DeesseJS work, decisions, and current status from repository and project records actually accessible in this session. Bound the timeframe and topic, cite sources, and state inaccessible sources. Read-only.
---

# Recall

Build a concise current-state brief from accessible evidence. Do not claim access to Cursor transcripts, ChatGPT conversations, or another private chat history unless that source is explicitly available in this session. Do not fabricate agent memory.

## Bound the search

1. Use the time window and topic the user names. If they say only "recent", use the last seven days and state the dates. If they ask what they have worked on broadly, use the active repository/workspace and the same default window. Do not silently expand the scope to other repositories or workspaces.
2. Use sources available in this session: active checkout status and git history; GitHub PRs, issues, reviews, and checks through available tools or authenticated `gh`; Nuclino DeesseJS records; and other connected project sources when present and relevant.
3. Search only records relevant to the named topic and time window. Verify live state for branches, PRs, and issues before describing them as open, merged, or current. A commit, PR body, or prior summary is evidence of what it records, not proof of present status.
4. Say which important sources were inaccessible, including private chat transcripts when not exposed. A missing result from an inaccessible system is not evidence that no work occurred there.

## Output

Lead with a short capsule of where the work stands. Then list relevant work items with their current status, key decisions or findings, blockers or unresolved questions, and the most useful next action when the user is preparing to resume. Cite commit hashes, PR/issue URLs, Nuclino item links, and repository paths. Keep unrelated work out and label uncertainty. This skill is read-only.
