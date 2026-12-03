# Synthetic incident-counting example

This example is fabricated for guidance. Its event IDs are local fixture references, not links to real conversations.

## Evidence

- `fixture:session-a#e1` at 09:00: a registry request returns HTTP 429; the agent waits for the retry window.
- `fixture:session-a#e2` at 09:02: the agent notes the same request is still in its retry window.
- `fixture:session-a#e3` at 09:05: a second message repeats that same registry request is still rate-limited; no recovery occurred between these events.
- `fixture:session-a#e4` at 09:10: the retry succeeds and work resumes.
- `fixture:session-a#e5` at 09:11: a separate deployment approval is requested and remains pending. It is a different gate that independently prevents the next step.

## Correct accounting

| Incident | Mentions | Distinct count | Classification | Evidence and limits |
| --- | ---: | ---: | --- | --- |
| Registry rate limit | 3 (`e1` to `e3`) | 1 | Provider limit; machine retry wait | One continuous episode until recovery at `e4`. Exact wait duration is measured only if the timestamps are complete. |
| Deployment approval | 1 (`e5`) | 1 | Approval dependency; human action needed | Separate gate from the registry limit. Pending duration is unknown because no resolution event is shown. |

Do not count the three registry messages as three blockers. Do not merge the approval into that incident just because it happened in the same session. Do not report how long the approval took, who caused a delay, or that a person interrupted work: the fixture has no evidence for those claims.

## Read-only report boundary

A retrospective may recommend measuring provider wait and recording approval start and resolution times next cycle. It must not change retry settings, request an approval, edit policy, contact anyone, or alter deployment state. Any such change requires a separate user decision and authorization.
