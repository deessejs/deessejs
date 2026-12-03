# DeesseJS user-flow feature map

This map records supported local candidates, not a coverage claim. Current live verification count: **0**. Each flow below is currently **Candidate, unverified**. Update status only with execution evidence and date. Local environment mechanics and safe commands live in [Local App Agent](../../local-app-agent/SKILL.md) and [the operator guide](../../../../docs/local-agent-worktrees.md).

| Flow | Entry | Status | Limits |
| --- | --- | --- | --- |
| [Sign in and protected home](sign-in.md) | `/login` | Candidate, unverified | Requires isolated fixtures and real UI login. |
| [Organization roster and invitations](organization-roster.md) | Organization member settings | Candidate, unverified | No member-removal action is available. |
| [CLI device authorization and organizations](cli-organization-list.md) | CLI `auth login`, then organization list | Candidate, unverified | Keep one-time code and tokens private. |
| [Public CLI template list](cli-template-list.md) | CLI template list | Candidate, unverified | Public metadata may be cached; no namespaced refresh flag. |

These are the top candidates supported by the current local operator workflow and source inspection. They are not exhaustive product coverage. Use [maintain-verification-skill](../../maintain-verification-skill/SKILL.md) to review for drift and gaps.
