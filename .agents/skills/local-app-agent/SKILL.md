---
name: local-app-agent
description: Run and functionally test DeesseJS in one local worktree through its browser UI and CLI.
---

# Test DeesseJS locally as an agent

Use this procedure only when a changed user journey needs the authenticated app or CLI locally, or when requested UI evidence requires it. Follow only the relevant journey steps. The canonical commands, prerequisites, isolated database behavior, and troubleshooting are maintained in [Local agent worktrees](../../../docs/local-agent-worktrees.md). Use that guide as the source of truth for environment mechanics and to choose a web-only runtime for marketing-site changes. Do not start the full app/API stack for a change confined to `apps/web`; use the workspace-scoped commands there. Keep this procedure for journeys that need the authenticated app, API, database, or CLI.

This skill covers functional app and CLI journeys. On a T3 VPS worktree, follow the root `AGENTS.md` VPS rule: pnpm is permitted for installs, builds, lint, and formatting, but tests and typechecks, including wrapper scripts that run them, run only in GitHub Actions. Do not run dev commands or start a local runtime. GitHub Actions runs tests, builds, and checks through existing workflows. Do not edit scripts or workflow files to make a check pass, disable checks, or bypass them. When changed behavior truly needs manual evidence, use a lightweight browser check against an already available preview and record the visible result; do not perform exhaustive browser verification. If no suitable preview is available, report the behavior as unverified. Write regression tests when needed and confirm an existing CI workflow runs them. Report missing CI coverage instead of silently waiving it.

## Safety

- Confirm the current worktree and preserve its existing edits and local state. Keep generated files, credentials, browser storage, and CLI auth files in that worktree.
- Use only its loopback PostgreSQL resources. Do not reset or clean data unless the task explicitly authorizes it.
- Multiple sessions may be operating at once. Never stop, kill, lock out, reset, clean, or otherwise interfere with another session or worktree. If ownership or contention is uncertain, stop the affected operation and message the user with the evidence.
- Never bypass Better Auth or manufacture a session. Use the real UI login and real device approval flow.
- The credentials command prints only this worktree's disposable fixture accounts after verifying its local development configuration. Never use it for shared or production credentials; see the operator guide for its scope checks.
- Treat database URLs, auth secrets, email links, device codes, session cookies, and CLI tokens as secrets. Use fixture passwords only for the real local login flow.

## Procedure

1. If this work is running on a T3 VPS, stop before local runtime setup: this skill does not authorize a local runtime there. Installs and other permitted pnpm commands follow the root `AGENTS.md` VPS rule. For environments where local runtime work is permitted by the user and task, follow the operator guide and continue with only the relevant journey.
2. Use a browser only when the changed journey requires manual evidence. Prefer an already available preview and inspect only the relevant visible behavior. Exhaustive screenshots, DOM/network/console audits, and broad browser exploration are out of scope unless explicitly requested.
3. The fixture, login, authenticated CLI, and logout procedures in steps 4-6 and 8 below apply only to a separately permitted non-T3 local runtime. They do not authorize proceeding after the T3 VPS stop above.
4. Retrieve the normal, member, or admin fixture credentials using the documented local credentials command. Sign in through the real login form, confirm the resulting identity and protected page, and keep normal-user denial and global-admin access as separate checks.
5. Inspect the seeded organization and member page after its member and invitation queries settle. Verify visible roles and report any missing UI action as a product limitation. Do not remove fixture members just to test permissions.
6. Run an API-backed CLI command such as `pnpm dev:agent cli -- organization list` and confirm the returned organization belongs to this worktree. If a CLI session is needed, use the real device-authorization flow and approve it as the same authenticated user. Keep its one-time code private; see the operator guide for the browser path and authenticated local automation fallback.
7. Do not run automated test suites from this workflow. GitHub Actions owns those checks and full builds through existing workflows. Manual browser evidence does not substitute for CI, and CI does not prove a user journey.
8. After an authenticated CLI command, run the documented CLI logout command. Confirm the local token is cleared and server sign-out succeeded. Check only the command's status output and whether the worktree auth file remains; never read or display token or session values. Report local cleanup separately if server sign-out is not confirmed.
9. Report the commands and evidence actually observed, plus any browser, credential-handoff, or database limitation. Do not infer a settled UI state from curl or an early document snapshot.

## Reference

- [Environment mechanics and test prerequisites](../../../docs/local-agent-worktrees.md)
- [Launcher implementation](../../../scripts/dev-agent.mjs)
- [Fixture seeder](../../../packages/database/scripts/dev-agent-seed.mjs)
- [Better Auth configuration](../../../packages/core/src/auth/index.ts)
- [CLI device authorization](../../../apps/cli/src/commands/auth/login.ts)
