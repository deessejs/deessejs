# CLI device authorization and organization list

**Status:** Candidate, unverified in this task.

## Feature and subfeatures

Authenticate the CLI through the normal device flow, then list organizations available to that user.

## User entry and source

The CLI starts at `apps/cli/src/commands/auth/login.ts`; the list command is `apps/cli/src/commands/organization/list.ts`. The UI approval route is `/device`.

## Drive in DeesseJS

Use Local App Agent's documented `pnpm dev:agent cli -- auth login --no-open` path and real browser approval, then its organization list and logout commands. Never expose a device code or token.

## Observable proof and side effects

Record successful authorization, organization identifiers/names returned by the real CLI, and logout result. This creates a worktree-local CLI token and session state; clear it with the documented logout flow.

## Limits and prerequisites

Requires isolated app readiness, fixture login, browser approval, and CLI support. Never manufacture a session or approve an unauthenticated request. Report sign-out separately if not confirmed.
