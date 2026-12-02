# Sign in and protected home

**Status:** Candidate, unverified in this task.

## Feature and subfeatures

Real credential login, session establishment, and access to the protected home page.

## User entry and source

The user opens `/login`. Relevant implementation includes `apps/app/app/(unprotected)/(auth)/login/page.tsx`, `apps/app/proxy.ts`, and `apps/app/app/(protected)/home/page.tsx`.

## Drive in DeesseJS

Use Local App Agent's isolated startup, readiness, fixture credential, and real browser login procedure. Do not create sessions directly or copy credential setup here.

## Observable proof and side effects

Capture the settled browser route and visible authenticated identity/home state after required requests complete. Login creates local session state and may update browser storage/cookies; never record their values.

## Limits and prerequisites

Requires a ready isolated worktree and disposable fixture credentials. Server readiness or an API request alone does not verify the UI journey.
