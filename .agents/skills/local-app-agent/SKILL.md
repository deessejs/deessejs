---
name: local-app-agent
description: Run and functionally test DeesseJS in one local worktree through its browser UI and CLI.
---

# Test DeesseJS locally as an agent

Use this procedure only when a changed user journey needs the authenticated app or CLI locally, or when requested UI evidence requires it. Follow only the relevant journey steps. The canonical commands, prerequisites, isolated database behavior, and troubleshooting are maintained in [Local agent worktrees](../../../docs/local-agent-worktrees.md). Use that guide as the source of truth for environment mechanics and to choose a web-only runtime for marketing-site changes. Do not start the full app/API stack for a change confined to `apps/web`; use the workspace-scoped commands there. Keep this procedure for journeys that need the authenticated app, API, database, or CLI.

This skill covers functional app and CLI journeys. Use a local runtime only when needed to validate a changed user journey or capture requested UI evidence. Local app startup does not authorize running automated test suites; GitHub CI owns suites, including focused tests, and full builds. Local preflight is limited to scoped lint, scoped typecheck, formatting, and diff sanity. When regression coverage is needed, write the tests and confirm CI runs them. Report missing CI coverage instead of silently waiving it.

## Safety

- Confirm the current worktree and preserve its existing edits and local state. Keep generated files, credentials, browser storage, and CLI auth files in that worktree.
- Use only its loopback PostgreSQL resources. Do not reset or clean data unless the task explicitly authorizes it.
- Multiple sessions may be operating at once. Never stop, kill, lock out, reset, clean, or otherwise interfere with another session or worktree. If ownership or contention is uncertain, stop the affected operation and message the user with the evidence.
- Never bypass Better Auth or manufacture a session. Use the real UI login and real device approval flow.
- The credentials command prints only this worktree's disposable fixture accounts after verifying its local development configuration. Never use it for shared or production credentials; see the operator guide for its scope checks.
- Treat database URLs, auth secrets, email links, device codes, session cookies, and CLI tokens as secrets. Use fixture passwords only for the real local login flow.

## Procedure

1. Start the current worktree with the canonical command documented in the operator guide. Run `pnpm dev:agent status` in another terminal and verify `/api/v1/ready` returns HTTP 200 with this worktree's marker.
2. Open the printed app port in T3 preview using the `environment-port` target. Inspect a screenshot and settled page DOM. For data-driven pages, wait for their required API calls and inspect request status and console before deciding that a page is stuck.
3. Retrieve the normal, member, or admin fixture credentials using the documented local credentials command. Sign in through the real login form, confirm the resulting identity and protected page, and keep normal-user denial and global-admin access as separate checks.
4. Inspect the seeded organization and member page after its member and invitation queries settle. Verify visible roles and report any missing UI action as a product limitation. Do not remove fixture members just to test permissions.
5. Run an API-backed CLI command such as `pnpm dev:agent cli -- organization list` and confirm the returned organization belongs to this worktree. If a CLI session is needed, use the real device-authorization flow and approve it as the same authenticated user. Keep its one-time code private; see the operator guide for the browser path and authenticated local automation fallback.
6. Do not run automated test suites from this local app workflow. GitHub CI runs `pnpm test:dev-agent` and the workspace suites. If a changed user journey needs manual validation, use the minimum runtime scope and browser steps above; this does not authorize a local suite.
7. After an authenticated CLI command, run the documented CLI logout command. Confirm the local token is cleared and server sign-out succeeded. Check only the command's status output and whether the worktree auth file remains; never read or display token or session values. Report local cleanup separately if server sign-out is not confirmed.
8. Report the commands and evidence actually observed, plus any browser, credential-handoff, or database limitation. Do not infer a settled UI state from curl or an early document snapshot.

## Reference

- [Environment mechanics and test prerequisites](../../../docs/local-agent-worktrees.md)
- [Launcher implementation](../../../scripts/dev-agent.mjs)
- [Fixture seeder](../../../packages/database/scripts/dev-agent-seed.mjs)
- [Better Auth configuration](../../../packages/core/src/auth/index.ts)
- [CLI device authorization](../../../apps/cli/src/commands/auth/login.ts)
