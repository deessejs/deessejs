# Babysit a pull request

Use for a requested status pass or explicitly requested monitoring loop. Read the current PR state, then address blockers in order: base/conflicts, review threads, failing checks, remaining checks. Re-read state after each material update. Do not merge, retarget, rebase, or force-push. Stop when the PR is merge-ready and report the evidence. A request to monitor does not authorize shipping.

## Owner and native watch

Each PR has one writer. The writer keeps its native `watch_pull_request` active across pending CI and stays responsible for the PR across turns. A finished turn with pending CI is not completion: end the turn only with the watch active, so the next wake arrives. Use the existing thread and watch. Do not start duplicate pollers, parallel per-PR polling, or sleep loops to wait on CI.

On each wake, validate the exact current head SHA against its checks and comments before acting. Act on actionable red checks, unresolved comments, or a superseded head that needs a fresh push. Do not wait on merge ordering to verify CI: a PR's checks verify its own head.

The orchestrator intervenes only for an actionable red or superseded head, or to unblock a dependency. Stop watching only when the PR is merged or closed, or when the writer hands off after exact-head results are verified.
